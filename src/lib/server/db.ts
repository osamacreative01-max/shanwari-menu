import "server-only";
import { promises as fs } from "fs";
import path from "path";
import { seedCategories, seedMenu, seedPromos, seedSettings } from "@/lib/seed";
import { DEFAULT_ACCESS, SECTIONS, type Category, type MenuItem, type Order, type OrderStatus, type Promo, type RoleAccess, type Settings, type TeamMember } from "@/lib/types";

/*
 * Storage for everything the restaurant edits, plus orders.
 *
 * - With SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY set (production on Vercel),
 *   data lives in Supabase (Postgres + Storage). See supabase/schema.sql.
 * - Without them (local development), data lives in .data/db.json and photo
 *   uploads in public/uploads.
 */

export type SiteData = {
  categories: Category[];
  menu: MenuItem[];
  settings: Settings;
  promos: Promo[];
};
export type DataKey = keyof SiteData;
export const DATA_KEYS: DataKey[] = ["categories", "menu", "settings", "promos"];

const SEED: SiteData = { categories: seedCategories, menu: seedMenu, settings: seedSettings, promos: seedPromos };

const SB_URL = process.env.SUPABASE_URL?.replace(/\/$/, "");
const SB_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
export const usingSupabase = Boolean(SB_URL && SB_KEY);

/* Old service_role keys are JWTs and go in Authorization too; new sb_secret_ keys only go in apikey. */
const authHeaders = (): Record<string, string> =>
  SB_KEY?.startsWith("eyJ") ? { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}` } : { apikey: SB_KEY ?? "" };

export class StorageNotConfigured extends Error {
  constructor() {
    super("No database is connected. Add SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in Vercel, then redeploy.");
  }
}

/* ---------------- Supabase (REST, no SDK needed) ---------------- */

async function sb(pathname: string, init: RequestInit = {}) {
  const res = await fetch(`${SB_URL}${pathname}`, {
    ...init,
    cache: "no-store",
    headers: {
      ...authHeaders(),
      "Content-Type": "application/json",
      ...(init.headers ?? {}),
    },
  });
  if (!res.ok) throw new Error(`Supabase ${res.status}: ${await res.text()}`);
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}

/* ---------------- local file fallback ---------------- */

const FILE = path.join(process.cwd(), ".data", "db.json");
type FileDb = Partial<SiteData> & { orders?: Order[]; team?: TeamMember[]; access?: RoleAccess };

async function readFile(): Promise<FileDb> {
  try {
    return JSON.parse(await fs.readFile(FILE, "utf8"));
  } catch {
    return {};
  }
}
async function writeFile(db: FileDb) {
  if (process.env.VERCEL) throw new StorageNotConfigured();
  await fs.mkdir(path.dirname(FILE), { recursive: true });
  await fs.writeFile(FILE, JSON.stringify(db, null, 2));
}

/* ---------------- site data ---------------- */

export async function getSiteData(): Promise<SiteData> {
  if (usingSupabase) {
    const rows: { key: DataKey; value: unknown }[] = await sb("/rest/v1/site_data?select=key,value");
    const out = { ...SEED } as Record<DataKey, unknown>;
    rows.forEach((r) => {
      if (DATA_KEYS.includes(r.key)) out[r.key] = r.value;
    });
    return out as SiteData;
  }
  const db = await readFile();
  return {
    categories: db.categories ?? SEED.categories,
    menu: db.menu ?? SEED.menu,
    settings: { ...SEED.settings, ...(db.settings ?? {}) },
    promos: db.promos ?? SEED.promos,
  };
}

/* ---------------- dashboard team (never sent to the public site) ---------------- */

export async function getTeam(): Promise<TeamMember[]> {
  if (usingSupabase) {
    const rows: { value: TeamMember[] }[] = await sb("/rest/v1/site_data?select=value&key=eq.team");
    return Array.isArray(rows[0]?.value) ? rows[0].value : [];
  }
  return (await readFile()).team ?? [];
}

export async function saveTeam(team: TeamMember[]) {
  if (usingSupabase) {
    await sb("/rest/v1/site_data", {
      method: "POST",
      headers: { Prefer: "resolution=merge-duplicates" },
      body: JSON.stringify({ key: "team", value: team }),
    });
    return;
  }
  const db = await readFile();
  db.team = team;
  await writeFile(db);
}

/** Which dashboard pages staff and the kitchen login may open (chosen on the Team page). */
export function cleanAccess(v: unknown): RoleAccess {
  const pick = (x: unknown, d: RoleAccess[keyof RoleAccess]) =>
    Array.isArray(x) ? SECTIONS.filter((s) => x.includes(s)) : d;
  const o = (v ?? {}) as Partial<Record<keyof RoleAccess, unknown>>;
  return { staff: pick(o.staff, DEFAULT_ACCESS.staff), kitchen: pick(o.kitchen, DEFAULT_ACCESS.kitchen) };
}

export async function getAccess(): Promise<RoleAccess> {
  if (usingSupabase) {
    const rows: { value: RoleAccess }[] = await sb("/rest/v1/site_data?select=value&key=eq.access");
    return cleanAccess(rows[0]?.value);
  }
  return cleanAccess((await readFile()).access);
}

export async function saveAccess(access: RoleAccess) {
  if (usingSupabase) {
    await sb("/rest/v1/site_data", {
      method: "POST",
      headers: { Prefer: "resolution=merge-duplicates" },
      body: JSON.stringify({ key: "access", value: access }),
    });
    return;
  }
  const db = await readFile();
  db.access = access;
  await writeFile(db);
}

export async function saveSiteData<K extends DataKey>(key: K, value: SiteData[K]) {
  if (usingSupabase) {
    await sb("/rest/v1/site_data", {
      method: "POST",
      headers: { Prefer: "resolution=merge-duplicates" },
      body: JSON.stringify([{ key, value, updated_at: new Date().toISOString() }]),
    });
    return;
  }
  const db = await readFile();
  db[key] = value;
  await writeFile(db);
}


/* ---------------- orders ---------------- */

type OrderRow = { id: string; number: number; status: OrderStatus; created_at: string; data: Omit<Order, "id" | "number" | "status" | "createdAt"> };
const fromRow = (r: OrderRow): Order => ({ ...r.data, id: r.id, number: r.number, status: r.status, createdAt: Date.parse(r.created_at) });

export async function createOrder(data: Omit<Order, "id" | "number" | "createdAt" | "status">, status: OrderStatus = "new"): Promise<Order> {
  const id = crypto.randomUUID().replace(/-/g, "").slice(0, 12);
  if (usingSupabase) {
    const rows: OrderRow[] = await sb("/rest/v1/orders", {
      method: "POST",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify({ id, status, data }),
    });
    return fromRow(rows[0]);
  }
  const db = await readFile();
  const orders = db.orders ?? [];
  const order: Order = { ...data, id, number: 1001 + orders.length, createdAt: Date.now(), status };
  db.orders = [order, ...orders];
  await writeFile(db);
  return order;
}

export async function getOrder(id: string): Promise<Order | null> {
  if (usingSupabase) {
    const rows: OrderRow[] = await sb(`/rest/v1/orders?id=eq.${encodeURIComponent(id)}&select=*`);
    return rows[0] ? fromRow(rows[0]) : null;
  }
  return (await readFile()).orders?.find((o) => o.id === id) ?? null;
}

export async function getOrderByNumber(number: number): Promise<Order | null> {
  if (!Number.isInteger(number) || number < 1) return null;
  if (usingSupabase) {
    const rows: OrderRow[] = await sb(`/rest/v1/orders?number=eq.${number}&select=*`);
    return rows[0] ? fromRow(rows[0]) : null;
  }
  return (await readFile()).orders?.find((o) => o.number === number) ?? null;
}

export async function listOrders(limit = 300): Promise<Order[]> {
  if (usingSupabase) {
    const rows: OrderRow[] = await sb(`/rest/v1/orders?select=*&order=created_at.desc&limit=${limit}`);
    return rows.map(fromRow);
  }
  return ((await readFile()).orders ?? []).slice(0, limit);
}

/** Every order placed in [from, to) (milliseconds), oldest first. Pages through Supabase 1000 rows at a time. */
export async function listOrdersBetween(from: number, to: number): Promise<Order[]> {
  if (usingSupabase) {
    const out: Order[] = [];
    const range = `created_at=gte.${new Date(from).toISOString()}&created_at=lt.${new Date(to).toISOString()}`;
    for (let offset = 0; offset < 50_000; offset += 1000) {
      const rows: OrderRow[] = await sb(`/rest/v1/orders?select=*&${range}&order=created_at.asc&limit=1000&offset=${offset}`);
      out.push(...rows.map(fromRow));
      if (rows.length < 1000) break;
    }
    return out;
  }
  return ((await readFile()).orders ?? []).filter((o) => o.createdAt >= from && o.createdAt < to).reverse();
}

/** Saves the customer's rating for an order (once). */
export async function setOrderFeedback(id: string, feedback: NonNullable<Order["feedback"]>) {
  if (usingSupabase) {
    const rows: OrderRow[] = await sb(`/rest/v1/orders?id=eq.${encodeURIComponent(id)}&select=*`);
    if (!rows[0]) return null;
    await sb(`/rest/v1/orders?id=eq.${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: JSON.stringify({ data: { ...rows[0].data, feedback } }),
    });
    return fromRow({ ...rows[0], data: { ...rows[0].data, feedback } });
  }
  const db = await readFile();
  const order = db.orders?.find((o) => o.id === id);
  if (!order) return null;
  order.feedback = feedback;
  await writeFile(db);
  return order;
}

/**
 * How many orders were placed since a time with this phone key or this network key.
 * Used to stop someone flooding the kitchen with fake orders.
 */
export async function countRecentOrders(since: number, keys: { phoneKey?: string; ipKey?: string }) {
  const sinceIso = new Date(since).toISOString();
  const count = async (field: "phoneKey" | "ipKey", value?: string) => {
    if (!value) return 0;
    if (usingSupabase) {
      const rows: { id: string }[] = await sb(
        `/rest/v1/orders?select=id&created_at=gte.${encodeURIComponent(sinceIso)}&data->>${field}=eq.${encodeURIComponent(value)}&limit=50`,
      );
      return rows.length;
    }
    return ((await readFile()).orders ?? []).filter((o) => o.createdAt >= since && o[field] === value).length;
  };
  const [phone, ip] = await Promise.all([count("phoneKey", keys.phoneKey), count("ipKey", keys.ipKey)]);
  return { phone, ip };
}

/** A signed-in customer's own orders, newest first. */
export async function listOrdersForUser(userId: string, limit = 50): Promise<Order[]> {
  if (usingSupabase) {
    const rows: OrderRow[] = await sb(
      `/rest/v1/orders?select=*&data->>userId=eq.${encodeURIComponent(userId)}&order=created_at.desc&limit=${limit}`,
    );
    return rows.map(fromRow);
  }
  return ((await readFile()).orders ?? []).filter((o) => o.userId === userId).slice(0, limit);
}

export async function setOrderStatus(id: string, status: OrderStatus) {
  if (usingSupabase) {
    await sb(`/rest/v1/orders?id=eq.${encodeURIComponent(id)}`, { method: "PATCH", body: JSON.stringify({ status }) });
    return;
  }
  const db = await readFile();
  db.orders = (db.orders ?? []).map((o) => (o.id === id ? { ...o, status } : o));
  await writeFile(db);
}

/** Counts one more print of the customer receipt and returns the new count. */
export async function countReceiptPrint(id: string): Promise<number> {
  if (usingSupabase) {
    const rows: OrderRow[] = await sb(`/rest/v1/orders?id=eq.${encodeURIComponent(id)}&select=*`);
    if (!rows[0]) return 0;
    const n = (rows[0].data.receiptPrints ?? 0) + 1;
    await sb(`/rest/v1/orders?id=eq.${encodeURIComponent(id)}`, { method: "PATCH", body: JSON.stringify({ data: { ...rows[0].data, receiptPrints: n } }) });
    return n;
  }
  const db = await readFile();
  let n = 0;
  db.orders = (db.orders ?? []).map((o) => (o.id === id ? { ...o, receiptPrints: (n = (o.receiptPrints ?? 0) + 1) } : o));
  await writeFile(db);
  return n;
}

/** Marks a counter order as paid (or not). */
export async function setOrderPaid(id: string, paid: boolean) {
  if (usingSupabase) {
    const rows: OrderRow[] = await sb(`/rest/v1/orders?id=eq.${encodeURIComponent(id)}&select=*`);
    if (!rows[0]) return;
    await sb(`/rest/v1/orders?id=eq.${encodeURIComponent(id)}`, { method: "PATCH", body: JSON.stringify({ data: { ...rows[0].data, paid } }) });
    return;
  }
  const db = await readFile();
  db.orders = (db.orders ?? []).map((o) => (o.id === id ? { ...o, paid } : o));
  await writeFile(db);
}

/** Owner shows (or hides) a customer review on the home page. */
export async function setFeedbackPublic(id: string, shown: boolean) {
  if (usingSupabase) {
    const rows: OrderRow[] = await sb(`/rest/v1/orders?id=eq.${encodeURIComponent(id)}&select=*`);
    const fb = rows[0]?.data.feedback;
    if (!fb) return false;
    await sb(`/rest/v1/orders?id=eq.${encodeURIComponent(id)}`, { method: "PATCH", body: JSON.stringify({ data: { ...rows[0].data, feedback: { ...fb, public: shown } } }) });
    return true;
  }
  const db = await readFile();
  let found = false;
  db.orders = (db.orders ?? []).map((o) => (o.id === id && o.feedback ? ((found = true), { ...o, feedback: { ...o.feedback, public: shown } }) : o));
  await writeFile(db);
  return found;
}

/** Reviews the owner chose to show on the site, newest first. Only a first name and initial leave the server. */
export async function publicReviews(limit = 20) {
  let orders: Order[];
  if (usingSupabase) {
    const rows: OrderRow[] = await sb(`/rest/v1/orders?select=*&data->feedback->>public=eq.true&order=created_at.desc&limit=${limit}`);
    orders = rows.map(fromRow);
  } else {
    orders = ((await readFile()).orders ?? []).filter((o) => o.feedback?.public);
  }
  return orders
    .filter((o) => o.feedback?.public && o.feedback.comment)
    .sort((a, b) => b.feedback!.at - a.feedback!.at)
    .slice(0, limit)
    .map((o) => {
      const [first = "", last = ""] = o.customer.name.trim().split(/\s+/);
      return {
        id: o.id.slice(0, 8),
        rating: o.feedback!.rating,
        comment: o.feedback!.comment!,
        at: o.feedback!.at,
        name: `${first.charAt(0).toUpperCase()}${first.slice(1).toLowerCase()}${last ? ` ${last.charAt(0).toUpperCase()}.` : ""}`,
      };
    });
}

/* ---------------- photo uploads ---------------- */

export async function uploadImage(file: File): Promise<string> {
  const ext = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "");
  const name = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const bytes = Buffer.from(await file.arrayBuffer());
  if (usingSupabase) {
    const res = await fetch(`${SB_URL}/storage/v1/object/dishes/${name}`, {
      method: "POST",
      headers: { ...authHeaders(), "Content-Type": file.type || "image/jpeg", "x-upsert": "true" },
      body: bytes,
    });
    if (!res.ok) throw new Error(`Upload failed: ${await res.text()}`);
    return `${SB_URL}/storage/v1/object/public/dishes/${name}`;
  }
  if (process.env.VERCEL) throw new StorageNotConfigured();
  const dir = path.join(process.cwd(), "public", "uploads");
  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(path.join(dir, name), bytes);
  return `/uploads/${name}`;
}
