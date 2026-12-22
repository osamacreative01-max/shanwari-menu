import { connection } from "next/server";
import { can, unauthorized } from "@/lib/server/auth";
import { listOrdersBetween, setFeedbackPublic } from "@/lib/server/db";

/** Shows or hides one review on the home page. */
export async function PATCH(request: Request) {
  if (!(await can("feedback"))) return unauthorized();
  const { orderId, public: shown } = await request.json().catch(() => ({}));
  if (typeof orderId !== "string" || typeof shown !== "boolean") return Response.json({ error: "Bad data." }, { status: 400 });
  const ok = await setFeedbackPublic(orderId.slice(0, 40), shown);
  return ok ? Response.json({ ok: true }) : Response.json({ error: "Review not found." }, { status: 404 });
}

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
