import { connection } from "next/server";
import { isAdmin, unauthorized } from "@/lib/server/auth";
import { DATA_KEYS, getSiteData, saveSiteData, type DataKey } from "@/lib/server/db";

/** Read (promos need this) and save one block of restaurant data: menu, categories, settings or promos. */
export async function GET(_req: Request, ctx: RouteContext<"/api/admin/data/[key]">) {
  await connection();
  if (!(await isAdmin())) return unauthorized();
  const { key } = await ctx.params;
  if (!DATA_KEYS.includes(key as DataKey)) return Response.json({ error: "Unknown data." }, { status: 404 });
  const data = await getSiteData();
  return Response.json({ value: data[key as DataKey] });
}

export async function PUT(request: Request, ctx: RouteContext<"/api/admin/data/[key]">) {
  if (!(await isAdmin())) return unauthorized();
  const { key } = await ctx.params;
  if (!DATA_KEYS.includes(key as DataKey)) return Response.json({ error: "Unknown data." }, { status: 404 });
  const { value } = await request.json().catch(() => ({ value: undefined }));
  if (value === undefined || value === null) return Response.json({ error: "Nothing to save." }, { status: 400 });
  if (key !== "settings" && !Array.isArray(value)) return Response.json({ error: "Bad data." }, { status: 400 });
  try {
    await saveSiteData(key as DataKey, value);
    return Response.json({ ok: true });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 500 });
  }
}
