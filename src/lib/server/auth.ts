import "server-only";
import { createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";

/*
 * One shared staff password (ADMIN_PASSWORD). Signing in sets an httpOnly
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

export async function isAdmin() {
  const v = (await cookies()).get(COOKIE)?.value;
  if (!v) return false;
  const [exp, sig] = v.split(".");
  return !!exp && !!sig && safeEqual(sig, sign(exp)) && Number(exp) > Date.now();
}

export function unauthorized() {
  return Response.json({ error: "Please sign in again." }, { status: 401 });
}
