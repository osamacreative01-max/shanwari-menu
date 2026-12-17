"use client";

/*
 * Client data layer.
 *
 * - Menu, categories and settings come from the server (/api/site), so a
 *   change made in the dashboard shows for every customer.
 * - The basket and order type stay in this browser (localStorage).
 * - Dashboard edits save to the server straight away (/api/admin/...).
 */
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { useEffect, useSyncExternalStore } from "react";
import { seedCategories, seedMenu, seedSettings } from "./seed";
import type { CartLine, Category, MenuItem, Order, OrderStatus, OrderType, Promo, Settings } from "./types";

type SaveState = { status: "idle" | "saving" | "saved" | "error"; message?: string };
type SaveKey = "menu" | "categories" | "settings" | "promos";

type State = {
  categories: Category[];
  menu: MenuItem[];
  settings: Settings;
  siteLoaded: boolean;

  cart: CartLine[];
  cartOpen: boolean;
  orderType: OrderType;
  lastOrderId?: string;

  // dashboard only
  orders: Order[];
  promos: Promo[];
  save: SaveState;

  loadSite: () => Promise<void>;
  setCartOpen: (v: boolean) => void;
  setOrderType: (t: OrderType) => void;
  /** Table number from a QR code in the shop (sur place), or null. Kept for the browser tab only. */
  table: string | null;
  setTable: (t: string | null) => void;
  addToCart: (line: Omit<CartLine, "key">) => void;
  setQty: (key: string, qty: number) => void;
  clearCart: () => void;
  placeOrder: (body: unknown) => Promise<Order>;

  loadOrders: () => Promise<void>;
  setOrderStatus: (id: string, s: OrderStatus) => void;
  setOrderPaid: (id: string, paid: boolean) => void;
  loadPromos: () => Promise<void>;

  upsertItem: (item: MenuItem) => void;
  deleteItem: (id: string) => void;
  toggleAvailable: (id: string) => void;
  upsertCategory: (c: Category) => void;
  deleteCategory: (id: string) => void;
  updateSettings: (p: Partial<Settings>) => void;
  setBusy: (busy: boolean) => void;
  setPromos: (p: Promo[]) => void;
};

async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, { cache: "no-store", ...init, headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) } });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && url.startsWith("/api/admin")) window.dispatchEvent(new Event("eo:signed-out"));
  if (!res.ok) throw new Error(data.error || `Something went wrong (${res.status}).`);
  return data as T;
}

/* Saves are debounced per block, so typing in a text box doesn't send a request per key. */
const timers: Partial<Record<SaveKey, ReturnType<typeof setTimeout>>> = {};

export const useStore = create<State>()(
  persist(
    (set, get) => {
      const queueSave = (key: SaveKey, delay = 500) => {
        set({ save: { status: "saving" } });
        clearTimeout(timers[key]);
        timers[key] = setTimeout(async () => {
          try {
            await api(`/api/admin/data/${key}`, { method: "PUT", body: JSON.stringify({ value: get()[key] }) });
            set({ save: { status: "saved" } });
            setTimeout(() => get().save.status === "saved" && set({ save: { status: "idle" } }), 2500);
          } catch (e) {
            set({ save: { status: "error", message: (e as Error).message } });
          }
        }, delay);
      };

      return {
        categories: seedCategories,
        menu: seedMenu,
        settings: seedSettings,
        siteLoaded: false,
        cart: [],
        cartOpen: false,
        orderType: "delivery",
        orders: [],
        promos: [],
        save: { status: "idle" },

        loadSite: async () => {
          // Don't overwrite an edit that hasn't reached the server yet.
          if (get().save.status === "saving") return;
          try {
            const d = await api<{ categories: Category[]; menu: MenuItem[]; settings: Settings }>("/api/site");
            set({ categories: d.categories, menu: d.menu, settings: d.settings, siteLoaded: true });
          } catch {
            set({ siteLoaded: true });
          }
        },

        setCartOpen: (v) => set({ cartOpen: v }),
        setOrderType: (t) => set({ orderType: t }),
        table: null,
        setTable: (t) => set(t ? { table: t, orderType: "collection" } : { table: null }),
        addToCart: (line) => {
          const key = line.itemId + "|" + line.choices.map((c) => c.label).join(",") + "|" + (line.note ?? "");
          const cart = get().cart;
          const found = cart.find((l) => l.key === key);
          set({ cart: found ? cart.map((l) => (l.key === key ? { ...l, qty: l.qty + line.qty } : l)) : [...cart, { ...line, key }] });
        },
        setQty: (key, qty) =>
          set({ cart: qty <= 0 ? get().cart.filter((l) => l.key !== key) : get().cart.map((l) => (l.key === key ? { ...l, qty } : l)) }),
        clearCart: () => set({ cart: [] }),

        placeOrder: async (body) => {
          const { order } = await api<{ order: Order }>("/api/orders", { method: "POST", body: JSON.stringify(body) });
          set({ cart: [], lastOrderId: order.id });
          return order;
        },

        loadOrders: async () => {
          const { orders } = await api<{ orders: Order[] }>("/api/admin/orders");
          set({ orders });
        },
        setOrderStatus: (id, status) => {
          set({ orders: get().orders.map((o) => (o.id === id ? { ...o, status } : o)) });
          api(`/api/admin/orders/${id}`, { method: "PATCH", body: JSON.stringify({ status }) }).catch((e) =>
            set({ save: { status: "error", message: (e as Error).message } }),
          );
        },
        setOrderPaid: (id, paid) => {
          set({ orders: get().orders.map((o) => (o.id === id ? { ...o, paid } : o)) });
          api(`/api/admin/orders/${id}`, { method: "PATCH", body: JSON.stringify({ paid }) }).catch((e) =>
            set({ save: { status: "error", message: (e as Error).message } }),
          );
        },
        loadPromos: async () => {
          const { value } = await api<{ value: Promo[] }>("/api/admin/data/promos");
          set({ promos: value });
        },

        upsertItem: (item) => {
          const menu = get().menu;
          set({ menu: menu.some((m) => m.id === item.id) ? menu.map((m) => (m.id === item.id ? item : m)) : [...menu, item] });
          queueSave("menu", 0);
        },
        deleteItem: (id) => {
          set({ menu: get().menu.filter((m) => m.id !== id) });
          queueSave("menu", 0);
        },
        toggleAvailable: (id) => {
          set({ menu: get().menu.map((m) => (m.id === id ? { ...m, available: !m.available } : m)) });
          queueSave("menu", 0);
        },
        upsertCategory: (c) => {
          const cats = get().categories;
          set({ categories: cats.some((x) => x.id === c.id) ? cats.map((x) => (x.id === c.id ? c : x)) : [...cats, c] });
          queueSave("categories");
        },
        deleteCategory: (id) => {
          set({ categories: get().categories.filter((c) => c.id !== id) });
          queueSave("categories", 0);
        },
        setBusy: (busy) => {
          set({ settings: { ...get().settings, busy }, save: { status: "saving" } });
          api("/api/admin/kitchen", { method: "PATCH", body: JSON.stringify({ busy }) })
            .then(() => set({ save: { status: "saved" } }))
            .catch((e) => set({ settings: { ...get().settings, busy: !busy }, save: { status: "error", message: (e as Error).message } }));
        },
        updateSettings: (p) => {
          set({ settings: { ...get().settings, ...p } });
          queueSave("settings", 700);
        },
        setPromos: (p) => {
          set({ promos: p });
          queueSave("promos", 0);
        },
      };
    },
    {
      name: "ember-oak-v3",
      // Only the visitor's own things are kept in the browser.
      partialize: (s) => ({ cart: s.cart, orderType: s.orderType, lastOrderId: s.lastOrderId }),
    },
  ),
);

/** Loads the live menu, refreshes it when the tab comes back into view, and keeps the basket in step across tabs. */
export function useSiteSync() {
  useEffect(() => {
    const load = () => useStore.getState().loadSite();
    load();
    const onFocus = () => document.visibilityState === "visible" && load();
    const onStorage = (e: StorageEvent) => e.key === "ember-oak-v3" && useStore.persist.rehydrate();
    const t = setInterval(load, 60_000);
    document.addEventListener("visibilitychange", onFocus);
    window.addEventListener("storage", onStorage);
    return () => {
      clearInterval(t);
      document.removeEventListener("visibilitychange", onFocus);
      window.removeEventListener("storage", onStorage);
    };
  }, []);
}

/** True once localStorage has loaded, to avoid a hydration mismatch. */
export function useHydrated() {
  return useSyncExternalStore(
    (cb) => useStore.persist.onFinishHydration(cb),
    () => useStore.persist.hasHydrated(),
    () => false,
  );
}

/** Uploads a dish photo and returns its address. */
export async function uploadPhoto(file: File): Promise<string> {
  const form = new FormData();
  form.append("file", file);
  const res = await fetch("/api/admin/upload", { method: "POST", body: form });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Upload failed.");
  return data.url;
}
