import "server-only";
import { createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";
import { auth, currentUser } from "@clerk/nextjs/server";
import { clerkEnabled } from "@/lib/clerk";
import { getAccess, getTeam } from "@/lib/server/db";
import { DEFAULT_ACCESS, SECTIONS, type RoleAccess, type Section, type TeamRole } from "@/lib/types";

/*
 * With Clerk on, the dashboard is for signed-in users with a verified email:
 * emails in ADMIN_EMAILS (comma separated, set in Vercel) are always owners;
 * owners can add more owners, staff or a kitchen login on the Team page, and
 * tick which dashboard pages staff and the kitchen may open. Without Clerk:
 * one shared staff password (ADMIN_PASSWORD). Signing in sets an httpOnly
 * cookie signed with SESSION_SECRET. Local development falls back to "1234".
 */
const COOKIE = "eo_admin";
const PASSWORD = process.env.ADMIN_PASSWORD || (process.env.VERCEL ? "" : "1234");
const SECRET = process.env.SESSION_SECRET || `dev-secret:${PASSWORD}`;

const sign = (v: string) => createHmac("sha256", SECRET).update(v).digest("hex");

function safeEqual(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export const passwordConfigured = () => PASSWORD.length > 0;

export function checkPassword(input: string) {
  return passwordConfigured() && safeEqual(input, PASSWORD);
}

export async function startSession() {
  const exp = String(Date.now() + 1000 * 60 * 60 * 12); // 12 hours
  (await cookies()).set(COOKIE, `${exp}.${sign(exp)}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 12,
  });
}

export async function endSession() {
  (await cookies()).delete(COOKIE);
}

const ADMIN_EMAILS = (process.env.ADMIN_EMAILS ?? "")
  .split(",")
  .map((e) => e.trim().toLowerCase())
  .filter(Boolean);

/** The signed-in Clerk user's id, or null (also null when Clerk is off). */
export async function customerId() {
  if (!clerkEnabled) return null;
  return (await auth()).userId ?? null;
}

type AdminState = { signedIn: boolean; email: string | null; admin: boolean; role: TeamRole | null; adminListSet: boolean };

/*
 * The dashboard polls every few seconds. Looking the user up at Clerk on every
 * request is slow, so a user's admin check is remembered for one minute.
 */
const CHECK_TTL = 60_000;
const checked = new Map<string, { at: number; state: AdminState }>();

/** Forget remembered roles, so a Team change counts at once. */
export function clearRoleCache() {
  checked.clear();
  accessCache = null;
}

/** The owners named in Vercel (ADMIN_EMAILS). The Team page can't remove them. */
export const envOwners = () => [...ADMIN_EMAILS];

/** Who is looking at the dashboard, for the sign-in screen. */
export async function clerkAdminState(): Promise<AdminState> {
  const adminListSet = ADMIN_EMAILS.length > 0;
  const userId = clerkEnabled ? (await auth()).userId : null;
  if (!userId) return { signedIn: false, email: null, admin: false, role: null, adminListSet };

  const hit = checked.get(userId);
  if (hit && Date.now() - hit.at < CHECK_TTL) return hit.state;

  const user = await currentUser();
  const emails = (user?.emailAddresses ?? [])
    .filter((e) => e.verification?.status === "verified")
    .map((e) => e.emailAddress.toLowerCase());
  let role: TeamRole | null = emails.some((e) => ADMIN_EMAILS.includes(e)) ? "owner" : null;
  if (!role && emails.length) {
    const team = await getTeam().catch(() => []);
    const roles = team.filter((m) => emails.includes(m.email.toLowerCase())).map((m) => m.role);
    role = roles.includes("owner") ? "owner" : roles.includes("staff") ? "staff" : roles.includes("kitchen") ? "kitchen" : null;
  }
  const state: AdminState = {
    signedIn: Boolean(user),
    email: user?.primaryEmailAddress?.emailAddress ?? emails[0] ?? null,
    admin: role !== null,
    role,
    adminListSet,
  };
  if (checked.size > 500) checked.clear();
  checked.set(userId, { at: Date.now(), state });
  return state;
}

/** The dashboard role of whoever is asking: "owner", "staff" or null. The shared password counts as owner. */
export async function dashboardRole(): Promise<TeamRole | null> {
  if (clerkEnabled) return (await clerkAdminState()).role;
  const v = (await cookies()).get(COOKIE)?.value;
  if (!v) return null;
  const [exp, sig] = v.split(".");
  return !!exp && !!sig && safeEqual(sig, sign(exp)) && Number(exp) > Date.now() ? "owner" : null;
}

/** Owner only: the Team page (who can sign in, and what staff and the kitchen may open). */
export async function isAdmin() {
  return (await dashboardRole()) === "owner";
}

/*
 * Pages the asker may use. Owners: all. Staff and the kitchen login: what the
 * owner ticked on the Team page. Remembered briefly, like roles.
 */
let accessCache: { at: number; value: RoleAccess } | null = null;
export async function mySections(role?: TeamRole | null): Promise<Section[]> {
  const r = role === undefined ? await dashboardRole() : role;
  if (!r) return [];
  if (r === "owner") return [...SECTIONS];
  if (!accessCache || Date.now() - accessCache.at > CHECK_TTL) accessCache = { at: Date.now(), value: await getAccess().catch(() => DEFAULT_ACCESS) };
  return accessCache.value[r];
}

/** True if the asker may use at least one of these pages. */
export async function can(...sections: Section[]) {
  const mine = await mySections();
  return sections.some((s) => mine.includes(s));
}

export function unauthorized() {
  return Response.json({ error: "Please sign in again." }, { status: 401 });
}
