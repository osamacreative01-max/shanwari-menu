import { connection } from "next/server";
import { clerkAdminState, isAdmin } from "@/lib/server/auth";
import { usingSupabase } from "@/lib/server/db";
import { clerkEnabled } from "@/lib/clerk";

export async function GET() {
  await connection();
  const database = usingSupabase ? "supabase" : process.env.VERCEL ? "none" : "local";
  if (!clerkEnabled) return Response.json({ admin: await isAdmin(), database, clerk: false });
  const s = await clerkAdminState();
  return Response.json({ admin: s.admin, database, clerk: true, signedIn: s.signedIn, email: s.email, adminListSet: s.adminListSet });
}
