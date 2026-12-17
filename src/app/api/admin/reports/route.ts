import { connection } from "next/server";
import { can, unauthorized } from "@/lib/server/auth";
import { listOrdersBetween } from "@/lib/server/db";

const DAY = 86_400_000;

/** Orders between ?from and ?to (ms), trimmed to what the reports need. At most 400 days. */
export async function GET(request: Request) {
  await connection();
  if (!(await can("reports"))) return unauthorized();
  const url = new URL(request.url);
  const from = Number(url.searchParams.get("from"));
  const to = Number(url.searchParams.get("to"));
  if (!Number.isFinite(from) || !Number.isFinite(to) || to <= from || to - from > 400 * DAY)
    return Response.json({ error: "Choose a period of up to 400 days." }, { status: 400 });
  try {
    const orders = await listOrdersBetween(from, to);
    return Response.json(
      {
        orders: orders.map((o) => ({
          id: o.id,
          number: o.number,
          createdAt: o.createdAt,
          status: o.status,
          type: o.type,
          payment: o.payment,
          subtotal: o.subtotal,
          deliveryFee: o.deliveryFee,
          discount: o.discount + (o.dealDiscount ?? 0),
          total: o.total,
          vat: o.vat,
          customer: o.customer.name,
          lines: o.lines.map((l) => ({ name: l.name, qty: l.qty, unitPrice: l.unitPrice })),
        })),
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 500 });
  }
}
