import { connection } from "next/server";
import { clearRoleCache, envOwners, isAdmin, unauthorized } from "@/lib/server/auth";
import { cleanAccess, getAccess, getTeam, saveAccess, saveTeam } from "@/lib/server/db";
import type { TeamMember } from "@/lib/types";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Owners only: who can open the dashboard, and as what. */
export async function GET() {
  await connection();
  if (!(await isAdmin())) return unauthorized();
  return Response.json({ team: await getTeam(), access: await getAccess(), envOwners: envOwners() }, { headers: { "Cache-Control": "no-store" } });
}

export async function PUT(request: Request) {
  if (!(await isAdmin())) return unauthorized();
  const { team, access } = await request.json().catch(() => ({ team: null }));
  if (access !== undefined && team === undefined) {
    const clean = cleanAccess(access);
    try {
      await saveAccess(clean);
      clearRoleCache();
      return Response.json({ ok: true, access: clean });
    } catch (e) {
      return Response.json({ error: (e as Error).message }, { status: 500 });
    }
  }
  if (!Array.isArray(team)) return Response.json({ error: "Bad data." }, { status: 400 });
  const seen = new Set(envOwners());
  const clean: TeamMember[] = [];
  for (const m of team) {
    const email = String(m?.email ?? "").trim().toLowerCase();
    if (!EMAIL.test(email)) return Response.json({ error: `Not a valid email: ${email || "(empty)"}` }, { status: 400 });
    if (seen.has(email)) continue; // owners from Vercel and duplicates
    seen.add(email);
    clean.push({ email, role: m.role === "owner" ? "owner" : m.role === "kitchen" ? "kitchen" : "staff", name: String(m.name ?? "").trim().slice(0, 60) || undefined });
  }
  try {
    await saveTeam(clean.slice(0, 50));
    clearRoleCache();
    return Response.json({ ok: true, team: clean });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 500 });
  }
}
