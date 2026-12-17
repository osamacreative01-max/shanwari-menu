import { connection } from "next/server";
import { getOrder } from "@/lib/server/db";

/** Order status for the customer's tracking page. The id is a long random string. */
export async function GET(_req: Request, ctx: RouteContext<"/api/orders/[id]">) {
  await connection();
  const { id } = await ctx.params;
  const order = await getOrder(id);
  if (!order) return Response.json({ error: "Commande introuvable." }, { status: 404 });
  // Anti-spam keys stay on the server.
  const { phoneKey: _p, ipKey: _i, ...publicOrder } = order;
  void _p;
  void _i;
  return Response.json({ order: publicOrder }, { headers: { "Cache-Control": "no-store" } });
}
