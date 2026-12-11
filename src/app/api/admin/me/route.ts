import { connection } from "next/server";
import { isAdmin } from "@/lib/server/auth";
import { usingSupabase } from "@/lib/server/db";

export async function GET() {
  await connection();
  return Response.json({ admin: await isAdmin(), database: usingSupabase ? "supabase" : process.env.VERCEL ? "none" : "local" });
}
