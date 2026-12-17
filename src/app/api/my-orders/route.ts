import { connection } from "next/server";
import { customerId } from "@/lib/server/auth";
import { listOrdersForUser } from "@/lib/server/db";

/** The signed-in customer's own orders. */
export async function GET() {
  await connection();
  const userId = await customerId();
  if (!userId) return Response.json({ error: "Connectez-vous pour voir vos commandes." }, { status: 401 });
  try {
    const orders = await listOrdersForUser(userId);
    // Only what the customer needs to see.
    return Response.json({
      orders: orders.map((o) => ({
        id: o.id,
        number: o.number,
        createdAt: o.createdAt,
        status: o.status,
        type: o.type,
        dineIn: o.dineIn || undefined,
        table: o.table,
        total: o.total,
        lines: o.lines.map((l) => ({ itemId: l.itemId, name: l.name, qty: l.qty, choices: l.choices, note: l.note })),
        feedback: o.feedback ? { rating: o.feedback.rating } : undefined,
      })),
    });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 500 });
  }
}
