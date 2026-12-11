import { connection } from "next/server";
import { isAdmin, unauthorized } from "@/lib/server/auth";
import { listOrders } from "@/lib/server/db";

export async function GET() {
  await connection();
  if (!(await isAdmin())) return unauthorized();
  try {
    return Response.json({ orders: await listOrders() }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 500 });
  }
}
