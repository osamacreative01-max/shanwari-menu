import { isAdmin, unauthorized } from "@/lib/server/auth";
import { setOrderStatus } from "@/lib/server/db";
import type { OrderStatus } from "@/lib/types";

const STATUSES: OrderStatus[] = ["new", "accepted", "preparing", "ready", "out", "completed", "rejected"];

export async function PATCH(request: Request, ctx: RouteContext<"/api/admin/orders/[id]">) {
  if (!(await isAdmin())) return unauthorized();
  const { id } = await ctx.params;
  const { status } = await request.json().catch(() => ({}));
  if (!STATUSES.includes(status)) return Response.json({ error: "Unknown status." }, { status: 400 });
  try {
    await setOrderStatus(id, status);
    return Response.json({ ok: true });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 500 });
  }
}
