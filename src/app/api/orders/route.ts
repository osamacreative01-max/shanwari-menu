import { createOrder, getSiteData } from "@/lib/server/db";
import { priceOrder, type OrderRequest } from "@/lib/server/pricing";
import { customerId } from "@/lib/server/auth";

/** Places an order. Prices are worked out again here from the live menu. */
export async function POST(request: Request) {
  let body: OrderRequest;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Bad request." }, { status: 400 });
  }
  try {
    const site = await getSiteData();
    const { order, error } = priceOrder(body, site);
    if (error || !order) return Response.json({ error }, { status: 422 });
    // Signed-in customers get the order on their account; guests order as before.
    const userId = (await customerId()) ?? undefined;
    // Production: create and confirm a Stripe PaymentIntent before saving a card order.
    const saved = await createOrder({ ...order, userId });
    return Response.json({ order: saved });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 500 });
  }
}
