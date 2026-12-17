import { connection } from "next/server";
import { can, unauthorized } from "@/lib/server/auth";
import { listOrdersBetween } from "@/lib/server/db";

/** Every rating customers left, newest first. */
export async function GET() {
  await connection();
  if (!(await can("feedback"))) return unauthorized();
  try {
    const orders = await listOrdersBetween(0, Date.now() + 60_000);
    const feedback = orders
      .filter((o) => o.feedback)
      .map((o) => ({
        orderId: o.id,
        number: o.number,
        orderedAt: o.createdAt,
        type: o.type,
        customer: o.customer.name,
        phone: o.customer.phone,
        lines: o.lines.map((l) => `${l.qty} × ${l.name}`).join(", "),
        ...o.feedback!,
      }))
      .sort((a, b) => b.at - a.at);
    return Response.json({ feedback }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 500 });
  }
}
