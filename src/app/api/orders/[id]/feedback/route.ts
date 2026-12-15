import { getOrder, setOrderFeedback } from "@/lib/server/db";

/** The customer rates a finished order, once. The order id is a long random string only they have. */
export async function POST(request: Request, ctx: RouteContext<"/api/orders/[id]/feedback">) {
  const { id } = await ctx.params;
  const body = await request.json().catch(() => ({}));
  const rating = Number(body.rating);
  const comment = typeof body.comment === "string" ? body.comment.trim().slice(0, 500) : "";
  if (!Number.isInteger(rating) || rating < 1 || rating > 5)
    return Response.json({ error: "Choisissez une note de 1 à 5 étoiles." }, { status: 400 });
  try {
    const order = await getOrder(id);
    if (!order) return Response.json({ error: "Commande introuvable." }, { status: 404 });
    if (order.status !== "completed")
      return Response.json({ error: "Vous pourrez donner votre avis une fois la commande terminée." }, { status: 409 });
    if (order.feedback) return Response.json({ error: "Vous avez déjà donné votre avis pour cette commande." }, { status: 409 });
    const feedback = { rating, comment: comment || undefined, at: Date.now() };
    await setOrderFeedback(id, feedback);
    return Response.json({ feedback });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 500 });
  }
}
