import { createHmac } from "crypto";
import { countRecentOrders, createOrder, getSiteData } from "@/lib/server/db";
import { priceOrder, type OrderRequest } from "@/lib/server/pricing";
import { customerId } from "@/lib/server/auth";

/** Within this window, one phone may place PHONE_LIMIT orders and one network NETWORK_LIMIT. */
const WINDOW_MS = 15 * 60 * 1000;
const PHONE_LIMIT = 3;
const NETWORK_LIMIT = 6;

/** Last 9 digits, so "06 12 34 56 78" and "+33 6 12 34 56 78" count as the same phone. */
const phoneKey = (phone: string) => phone.replace(/\D/g, "").slice(-9) || undefined;

/** A one-way fingerprint of the visitor's network address; the address itself is never stored. */
function networkKey(request: Request) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0].trim() || request.headers.get("x-real-ip") || "";
  if (!ip) return undefined;
  const salt = process.env.CLERK_SECRET_KEY || process.env.ADMIN_PASSWORD || "watan-grill";
  return createHmac("sha256", salt).update(ip).digest("hex").slice(0, 16);
}

/** Places an order. Prices are worked out again here from the live menu. */
export async function POST(request: Request) {
  let body: OrderRequest;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Commande illisible. Rechargez la page et réessayez." }, { status: 400 });
  }
  try {
    const site = await getSiteData();
    const { order, error } = priceOrder(body, site);
    if (error || !order) return Response.json({ error }, { status: 422 });

    const keys = { phoneKey: phoneKey(order.customer.phone), ipKey: networkKey(request) };
    const recent = await countRecentOrders(Date.now() - WINDOW_MS, keys);
    if (recent.phone >= PHONE_LIMIT || recent.ip >= NETWORK_LIMIT) {
      const call = site.settings.phone ? ` Pour une commande urgente, appelez-nous au ${site.settings.phone}.` : "";
      return Response.json(
        { error: `Vous avez passé plusieurs commandes en peu de temps. Réessayez dans quelques minutes.${call}` },
        { status: 429 },
      );
    }

    // Signed-in customers get the order on their account; guests order as before.
    const userId = (await customerId()) ?? undefined;
    // Production: create and confirm a Stripe PaymentIntent before saving a card order.
    const saved = await createOrder({ ...order, userId, ...keys });
    return Response.json({ order: saved });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 500 });
  }
}
