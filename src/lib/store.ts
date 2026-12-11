"use client";

/*
 * Demo data layer. Everything lives in the browser (localStorage) so the
 * sample runs with no backend: edits in /admin show on the site at once,
 * across tabs. In production this file is swapped for Supabase calls,
 * with Stripe for payments.
 */
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { useEffect, useSyncExternalStore } from "react";
import { seedCategories, seedMenu, seedPromos, seedSettings } from "./seed";
import type { CartLine, Category, MenuItem, Order, OrderStatus, OrderType, Promo, Settings } from "./types";

type State = {
  categories: Category[];
  menu: MenuItem[];
  settings: Settings;
  promos: Promo[];
  orders: Order[];
  cart: CartLine[];
  cartOpen: boolean;
  orderType: OrderType;
  lastOrderId?: string;

  setCartOpen: (v: boolean) => void;
  setOrderType: (t: OrderType) => void;
  addToCart: (line: Omit<CartLine, "key">) => void;
  setQty: (key: string, qty: number) => void;
  clearCart: () => void;

  placeOrder: (o: Omit<Order, "id" | "number" | "createdAt" | "status">) => Order;
  setOrderStatus: (id: string, s: OrderStatus) => void;

  upsertItem: (item: MenuItem) => void;
  deleteItem: (id: string) => void;
  toggleAvailable: (id: string) => void;
  upsertCategory: (c: Category) => void;
  deleteCategory: (id: string) => void;
  updateSettings: (p: Partial<Settings>) => void;
  setPromos: (p: Promo[]) => void;
  resetDemo: () => void;
};

const initial = {
  categories: seedCategories,
  menu: seedMenu,
  settings: seedSettings,
  promos: seedPromos,
  orders: [] as Order[],
  cart: [] as CartLine[],
  cartOpen: false,
  orderType: "delivery" as OrderType,
};

export const useStore = create<State>()(
  persist(
    (set, get) => ({
      ...initial,
      setCartOpen: (v) => set({ cartOpen: v }),
      setOrderType: (t) => set({ orderType: t }),
      addToCart: (line) => {
        const key = line.itemId + "|" + line.choices.map((c) => c.label).join(",") + "|" + (line.note ?? "");
        const cart = get().cart;
        const found = cart.find((l) => l.key === key);
        set({
          cart: found
            ? cart.map((l) => (l.key === key ? { ...l, qty: l.qty + line.qty } : l))
            : [...cart, { ...line, key }],
        });
      },
      setQty: (key, qty) =>
        set({ cart: qty <= 0 ? get().cart.filter((l) => l.key !== key) : get().cart.map((l) => (l.key === key ? { ...l, qty } : l)) }),
      clearCart: () => set({ cart: [] }),

      placeOrder: (o) => {
        const orders = get().orders;
        const order: Order = {
          ...o,
          id: Math.random().toString(36).slice(2, 10),
          number: 1001 + orders.length,
          createdAt: Date.now(),
          status: "new",
        };
        set({ orders: [order, ...orders], cart: [], lastOrderId: order.id });
        return order;
      },
      setOrderStatus: (id, s) => set({ orders: get().orders.map((o) => (o.id === id ? { ...o, status: s } : o)) }),

      upsertItem: (item) => {
        const menu = get().menu;
        set({ menu: menu.some((m) => m.id === item.id) ? menu.map((m) => (m.id === item.id ? item : m)) : [...menu, item] });
      },
      deleteItem: (id) => set({ menu: get().menu.filter((m) => m.id !== id) }),
      toggleAvailable: (id) => set({ menu: get().menu.map((m) => (m.id === id ? { ...m, available: !m.available } : m)) }),
      upsertCategory: (c) => {
        const cats = get().categories;
        set({ categories: cats.some((x) => x.id === c.id) ? cats.map((x) => (x.id === c.id ? c : x)) : [...cats, c] });
      },
      deleteCategory: (id) => set({ categories: get().categories.filter((c) => c.id !== id) }),
      updateSettings: (p) => set({ settings: { ...get().settings, ...p } }),
      setPromos: (p) => set({ promos: p }),
      resetDemo: () => set({ ...initial }),
    }),
    {
      name: "ember-oak-v2",
      partialize: (s) => {
        const { cartOpen, ...rest } = s;
        void cartOpen;
        return rest;
      },
    },
  ),
);

/** Keeps every open tab in step: an order placed on the site rings in the dashboard. */
export function useCrossTabSync() {
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === "ember-oak-v2") useStore.persist.rehydrate();
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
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
