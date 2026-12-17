import { connection } from "next/server";
import { clerkAdminState, dashboardRole } from "@/lib/server/auth";
import { usingSupabase } from "@/lib/server/db";
import { clerkEnabled } from "@/lib/clerk";

export async function GET() {
  await connection();
  const database = usingSupabase ? "supabase" : process.env.VERCEL ? "none" : "local";
  if (!clerkEnabled) {
    const role = await dashboardRole();
    return Response.json({ admin: role !== null, role, database, clerk: false });
  }
  const s = await clerkAdminState();
  return Response.json({ admin: s.admin, role: s.role, database, clerk: true, signedIn: s.signedIn, email: s.email, adminListSet: s.adminListSet });
}
