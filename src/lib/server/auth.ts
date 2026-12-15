import "server-only";
import { createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";
import { auth, currentUser } from "@clerk/nextjs/server";
import { clerkEnabled } from "@/lib/clerk";

/*
 * With Clerk on, the dashboard is for signed-in users whose verified email is
 * listed in ADMIN_EMAILS (comma separated). Without Clerk:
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

type AdminState = { signedIn: boolean; email: string | null; admin: boolean; adminListSet: boolean };

/*
 * The dashboard polls every few seconds. Looking the user up at Clerk on every
 * request is slow, so a user's admin check is remembered for one minute.
 */
const CHECK_TTL = 60_000;
const checked = new Map<string, { at: number; state: AdminState }>();

/** Who is looking at the dashboard, for the sign-in screen. */
export async function clerkAdminState(): Promise<AdminState> {
  const adminListSet = ADMIN_EMAILS.length > 0;
  const userId = clerkEnabled ? (await auth()).userId : null;
  if (!userId) return { signedIn: false, email: null, admin: false, adminListSet };

  const hit = checked.get(userId);
  if (hit && Date.now() - hit.at < CHECK_TTL) return hit.state;

  const user = await currentUser();
  const emails = (user?.emailAddresses ?? [])
    .filter((e) => e.verification?.status === "verified")
    .map((e) => e.emailAddress.toLowerCase());
  const state = {
    signedIn: Boolean(user),
    email: user?.primaryEmailAddress?.emailAddress ?? emails[0] ?? null,
    admin: emails.some((e) => ADMIN_EMAILS.includes(e)),
    adminListSet,
  };
  if (checked.size > 500) checked.clear();
  checked.set(userId, { at: Date.now(), state });
  return state;
}

export async function isAdmin() {
  if (clerkEnabled) return (await clerkAdminState()).admin;
  const v = (await cookies()).get(COOKIE)?.value;
  if (!v) return false;
  const [exp, sig] = v.split(".");
  return !!exp && !!sig && safeEqual(sig, sign(exp)) && Number(exp) > Date.now();
}

export function unauthorized() {
  return Response.json({ error: "Please sign in again." }, { status: 401 });
}
