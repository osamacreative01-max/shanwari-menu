import { isCounterStaff, unauthorized } from "@/lib/server/auth";
import { createOrder, getSiteData } from "@/lib/server/db";
import { priceOrder, type OrderRequest } from "@/lib/server/pricing";
import { withReceiptCode } from "@/lib/server/receipt";

/**
 * Staff take an order for a customer standing in the shop (sur place or à emporter).
 * Prices come from the live menu, like online orders. The order goes straight to
 * the kitchen ("accepted"), so it lands in the "In the kitchen" column.
 */
export async function POST(request: Request) {
  if (!(await isCounterStaff())) return unauthorized();
  const body = (await request.json().catch(() => null)) as (Partial<OrderRequest> & { table?: string; paid?: boolean }) | null;
  if (!body) return Response.json({ error: "Bad request." }, { status: 400 });
  const dineIn = !!body.dineIn;
  const table = String(body.table ?? "").trim().slice(0, 10);
  const name = String(body.customer?.name ?? "").trim() || (dineIn ? (table ? `Table ${table}` : "Sur place") : "Client comptoir");
  const req: OrderRequest = {
    type: "collection",
    lines: Array.isArray(body.lines) ? body.lines : [],
    promo: body.promo,
    tipPercent: 0,
    slot: "ASAP",
    payment: body.payment === "card" ? "card" : "cash",
    marketingOptIn: false,
    allergyNote: body.allergyNote,
    customer: { name, phone: String(body.customer?.phone ?? ""), email: "" },
    dineIn,
  };
  try {
    const site = await getSiteData();
    const { order, error } = priceOrder(req, site, { counter: true });
    if (error || !order) return Response.json({ error }, { status: 422 });
    const saved = await createOrder({ ...order, source: "counter", dineIn, table: table || undefined, paid: !!body.paid }, "accepted");
    return Response.json({ order: withReceiptCode(saved) });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 500 });
  }
}
