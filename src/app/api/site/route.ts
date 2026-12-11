import { connection } from "next/server";
import { getSiteData } from "@/lib/server/db";

/** Public menu, settings and categories. Promo codes are never sent to the browser. */
export async function GET() {
  await connection();
  try {
    const { categories, menu, settings } = await getSiteData();
    return Response.json({ categories, menu, settings }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 500 });
  }
}
