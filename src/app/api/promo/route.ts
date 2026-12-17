import { getSiteData } from "@/lib/server/db";

/** Checks one promo code without sending the whole list to the browser. */
export async function POST(request: Request) {
  const { code } = await request.json().catch(() => ({ code: "" }));
  const { promos } = await getSiteData();
  const p = promos.find((x) => x.active && x.code === String(code ?? "").trim().toUpperCase());
  if (!p) return Response.json({ error: "Ce code n’est pas valide." }, { status: 404 });
  return Response.json({ promo: { code: p.code, percent: p.percent, minOrder: p.minOrder, active: true } });
}
