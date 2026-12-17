import { connection } from "next/server";
import { mySections, unauthorized } from "@/lib/server/auth";
import type { Section, Settings } from "@/lib/types";
import { DATA_KEYS, getSiteData, saveSiteData, type DataKey } from "@/lib/server/db";

/** Which Team page tick boxes allow each block of data. */
const NEEDS: Record<DataKey, Section[]> = { menu: ["menu"], categories: ["menu"], settings: ["hours", "content"], promos: ["promos"] };

/** Settings fields edited on the Website text page; everything else is Hours and delivery. */
const CONTENT_FIELDS: (keyof Settings)[] = ["name", "tagline", "area", "address", "phone", "email", "banner", "heroTitle", "heroText", "legalName", "siret", "vatNumber"];

/** Read (promos need this) and save one block of restaurant data: menu, categories, settings or promos. */
export async function GET(_req: Request, ctx: RouteContext<"/api/admin/data/[key]">) {
  await connection();
  const { key } = await ctx.params;
  if (!DATA_KEYS.includes(key as DataKey)) return Response.json({ error: "Unknown data." }, { status: 404 });
  const mine = await mySections();
  if (!NEEDS[key as DataKey].some((s) => mine.includes(s))) return unauthorized();
  const data = await getSiteData();
  return Response.json({ value: data[key as DataKey] });
}

export async function PUT(request: Request, ctx: RouteContext<"/api/admin/data/[key]">) {
  const { key } = await ctx.params;
  if (!DATA_KEYS.includes(key as DataKey)) return Response.json({ error: "Unknown data." }, { status: 404 });
  const mine = await mySections();
  if (!NEEDS[key as DataKey].some((s) => mine.includes(s))) return unauthorized();
  let { value } = await request.json().catch(() => ({ value: undefined }));
  if (value === undefined || value === null) return Response.json({ error: "Nothing to save." }, { status: 400 });
  if (key !== "settings" && !Array.isArray(value)) return Response.json({ error: "Bad data." }, { status: 400 });
  // Someone allowed only one of the two settings pages can't change the other one's fields.
  if (key === "settings" && !(mine.includes("hours") && mine.includes("content"))) {
    const saved = (await getSiteData()).settings;
    const mayContent = mine.includes("content");
    const next = { ...saved } as Record<string, unknown>;
    for (const [k, v] of Object.entries(value as Settings)) {
      const isContent = CONTENT_FIELDS.includes(k as keyof Settings);
      if (k !== "busy" && isContent === mayContent) next[k] = v;
    }
    value = next;
  }
  try {
    await saveSiteData(key as DataKey, value);
    return Response.json({ ok: true });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 500 });
  }
}
