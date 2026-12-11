import { isAdmin, unauthorized } from "@/lib/server/auth";
import { DATA_KEYS, saveSiteData, seedData } from "@/lib/server/db";

/** Puts the menu, categories, settings and promo codes back to the sample. Orders are kept. */
export async function POST() {
  if (!(await isAdmin())) return unauthorized();
  try {
    const seed = seedData();
    for (const key of DATA_KEYS) await saveSiteData(key, seed[key]);
    return Response.json({ ok: true });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 500 });
  }
}
