import "server-only";
import { createHmac } from "crypto";
import type { Order } from "@/lib/types";

/*
 * Each receipt carries a short code signed by the server. Anyone can check a
 * paper ticket at /verifier: a ticket edited by hand (other total, other date)
 * or invented won't match. The key never leaves the server.
 */
const KEY = process.env.RECEIPT_SECRET || process.env.SESSION_SECRET || process.env.CLERK_SECRET_KEY || "watan-grill-dev-receipts";

export function receiptCode(o: Pick<Order, "id" | "number" | "total" | "createdAt">) {
  const sig = createHmac("sha256", KEY).update(`${o.id}|${o.number}|${o.total}|${o.createdAt}`).digest("hex");
  return sig.slice(0, 8).toUpperCase().replace(/(.{4})/, "$1-");
}

/** Adds the verification code to orders sent to the dashboard (for printing). */
export const withReceiptCode = <T extends Order>(o: T) => ({ ...o, receiptCode: receiptCode(o) });
