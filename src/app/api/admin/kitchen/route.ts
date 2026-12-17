import { can, unauthorized } from "@/lib/server/auth";
import { getSiteData, saveSiteData } from "@/lib/server/db";

/** Staff and owners can pause or resume new online orders when the kitchen is overwhelmed. */
export async function PATCH(request: Request) {
  if (!(await can("orders", "hours"))) return unauthorized();
  const { busy } = await request.json().catch(() => ({}));
  if (typeof busy !== "boolean") return Response.json({ error: "Send { busy: true | false }." }, { status: 400 });
  try {
    const { settings } = await getSiteData();
    await saveSiteData("settings", { ...settings, busy });
    return Response.json({ ok: true, busy });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 500 });
  }
}
