import { connection } from "next/server";
import { getOrder } from "@/lib/server/db";

/** Order status for the customer's tracking page. The id is a long random string. */
export async function GET(_req: Request, ctx: RouteContext<"/api/orders/[id]">) {
  await connection();
  const { id } = await ctx.params;
  const order = await getOrder(id);
  if (!order) return Response.json({ error: "Order not found." }, { status: 404 });
  return Response.json({ order }, { headers: { "Cache-Control": "no-store" } });
}
