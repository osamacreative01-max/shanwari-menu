import { connection } from "next/server";
import { clerkClient } from "@clerk/nextjs/server";
import { can, unauthorized } from "@/lib/server/auth";
import { listOrdersBetween } from "@/lib/server/db";
import { clerkEnabled } from "@/lib/clerk";

type Customer = {
  name: string;
  phone: string;
  email: string;
  address: string;
  orders: number;
  spent: number; // cents, rejected orders left out
  firstOrder: number | null;
  lastOrder: number | null;
  marketingOptIn: boolean; // ticked the offers box on their latest order
  account: boolean; // has a sign-in account
  accountCreated: number | null;
};

const normPhone = (p: string) => p.replace(/[\s.-]/g, "").replace(/^\+33/, "0");

/** One row per customer, built from every order plus sign-in accounts that never ordered. */
export async function GET() {
  await connection();
  if (!(await can("customers"))) return unauthorized();
  try {
    const orders = await listOrdersBetween(0, Date.now() + 60_000);
    const byKey = new Map<string, Customer>();
    const keyFor = (phone: string, email: string) => (phone ? `p:${normPhone(phone)}` : `e:${email.toLowerCase()}`);
    const userEmail = new Map<string, string>(); // Clerk user id -> customer key

    for (const o of orders) {
      const c = o.customer;
      const key = keyFor(c.phone, c.email);
      const row =
        byKey.get(key) ??
        ({ name: "", phone: "", email: "", address: "", orders: 0, spent: 0, firstOrder: null, lastOrder: null, marketingOptIn: false, account: false, accountCreated: null } as Customer);
      // Orders come oldest first, so the latest details win.
      row.name = c.name || row.name;
      row.phone = c.phone || row.phone;
      row.email = c.email || row.email;
      row.address = c.address ? `${c.address}${c.postcode ? `, ${c.postcode}` : ""}` : row.address;
      row.marketingOptIn = o.marketingOptIn;
      row.orders += 1;
      if (o.status !== "rejected") row.spent += o.total;
      row.firstOrder ??= o.createdAt;
      row.lastOrder = o.createdAt;
      if (o.userId) {
        row.account = true;
        userEmail.set(o.userId, key);
      }
      byKey.set(key, row);
    }

    // Accounts that signed up but haven't ordered yet.
    if (clerkEnabled) {
      const client = await clerkClient();
      for (let offset = 0; offset < 10_000; offset += 500) {
        const { data } = await client.users.getUserList({ limit: 500, offset });
        for (const u of data) {
          const email = u.primaryEmailAddress?.emailAddress ?? u.emailAddresses[0]?.emailAddress ?? "";
          const existing =
            (userEmail.get(u.id) && byKey.get(userEmail.get(u.id)!)) ||
            [...byKey.values()].find((r) => email && r.email.toLowerCase() === email.toLowerCase());
          if (existing) {
            existing.account = true;
            existing.accountCreated = u.createdAt;
            continue;
          }
          byKey.set(`u:${u.id}`, {
            name: [u.firstName, u.lastName].filter(Boolean).join(" ") || u.username || "",
            phone: u.primaryPhoneNumber?.phoneNumber ?? "",
            email,
            address: "",
            orders: 0,
            spent: 0,
            firstOrder: null,
            lastOrder: null,
            marketingOptIn: false,
            account: true,
            accountCreated: u.createdAt,
          });
        }
        if (data.length < 500) break;
      }
    }

    const customers = [...byKey.values()].sort((a, b) => (b.lastOrder ?? b.accountCreated ?? 0) - (a.lastOrder ?? a.accountCreated ?? 0));
    return Response.json({ customers }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 500 });
  }
}
