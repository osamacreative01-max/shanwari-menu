import { connection } from "next/server";
import { can, unauthorized } from "@/lib/server/auth";
import { countReceiptPrint, getOrder, setOrderPaid, setOrderStatus } from "@/lib/server/db";
import { withReceiptCode } from "@/lib/server/receipt";
import type { OrderStatus } from "@/lib/types";

const STATUSES: OrderStatus[] = ["new", "accepted", "preparing", "ready", "out", "completed", "rejected"];

/** One order, for printing its kitchen slip or receipt. */
export async function GET(_request: Request, ctx: RouteContext<"/api/admin/orders/[id]">) {
  await connection();
  if (!(await can("orders"))) return unauthorized();
  const { id } = await ctx.params;
  const order = await getOrder(id);
  if (!order) return Response.json({ error: "Order not found." }, { status: 404 });
  return Response.json({ order: withReceiptCode(order) }, { headers: { "Cache-Control": "no-store" } });
}

/** Changes an order's status, marks a counter order as paid, or counts a receipt print. */
export async function PATCH(request: Request, ctx: RouteContext<"/api/admin/orders/[id]">) {
  if (!(await can("orders"))) return unauthorized();
  const { id } = await ctx.params;
  const { status, paid, printed } = await request.json().catch(() => ({}));
  try {
    if (printed === "receipt") return Response.json({ ok: true, receiptPrints: await countReceiptPrint(id) });
    if (typeof paid === "boolean") {
      await setOrderPaid(id, paid);
      return Response.json({ ok: true });
    }
    if (!STATUSES.includes(status)) return Response.json({ error: "Unknown status." }, { status: 400 });
    await setOrderStatus(id, status);
    return Response.json({ ok: true });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 500 });
  }
}
