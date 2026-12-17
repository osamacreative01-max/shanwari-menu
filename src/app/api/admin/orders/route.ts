import { connection } from "next/server";
import { isStaff, unauthorized } from "@/lib/server/auth";
import { listOrders } from "@/lib/server/db";
import { withReceiptCode } from "@/lib/server/receipt";

export async function GET() {
  await connection();
  if (!(await isStaff())) return unauthorized();
  try {
    return Response.json({ orders: (await listOrders()).map(withReceiptCode) }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 500 });
  }
}
