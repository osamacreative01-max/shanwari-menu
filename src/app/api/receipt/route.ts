import { timingSafeEqual } from "crypto";
import { connection } from "next/server";
import { getOrder, getOrderByNumber } from "@/lib/server/db";
import { receiptCode } from "@/lib/server/receipt";

const norm = (c: string) => c.toUpperCase().replace(/[^0-9A-F]/g, "");

/**
 * Checks a paper receipt: ?id=…&code=… (from its QR code) or ?number=…&code=…
 * (typed by hand). Answers only whether it is genuine, with the number, date,
 * total and status. No customer details.
 */
export async function GET(request: Request) {
  await connection();
  const q = new URL(request.url).searchParams;
  const code = norm(q.get("code") ?? "");
  if (code.length !== 8) return Response.json({ valid: false, error: "Le code de vérification a 8 caractères, par ex. 3F9A-0C21." }, { status: 400 });
  const id = q.get("id");
  const order = id ? await getOrder(id.slice(0, 40)) : await getOrderByNumber(Number(q.get("number")));
  const expected = order ? norm(receiptCode(order)) : "00000000";
  const valid = !!order && timingSafeEqual(Buffer.from(expected), Buffer.from(code));
  if (!valid || !order) return Response.json({ valid: false }, { headers: { "Cache-Control": "no-store" } });
  return Response.json(
    {
      valid: true,
      number: order.number,
      createdAt: order.createdAt,
      total: order.total,
      status: order.status,
      paid: order.source === "counter" ? !!order.paid : undefined,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
