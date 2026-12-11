import "server-only";
import type { CartLine, Order, OrderType } from "@/lib/types";
import { isOpenNow, parsePostcode, vatIncluded, zoneFor } from "@/lib/utils";
import type { SiteData } from "./db";

export type OrderRequest = {
  type: OrderType;
  lines: CartLine[];
  promo?: string;
  tipPercent: number;
  slot: string;
  payment: "card" | "cash";
  marketingOptIn: boolean;
  allergyNote?: string;
  customer: { name: string; phone: string; email: string; address?: string; postcode?: string };
};

/**
 * Re-prices an order from the live menu so a customer can't change prices in
 * the browser. Returns the order to store, or an error message.
 */
export function priceOrder(req: OrderRequest, site: SiteData): { order?: Omit<Order, "id" | "number" | "createdAt" | "status">; error?: string } {
  const { settings: s, menu, promos } = site;
  if (s.busy) return { error: "The kitchen is busy and has paused new orders. Please try again in a few minutes." };
  if (!s.demoAlwaysOpen && !isOpenNow(s)) return { error: "We’re closed right now." };
  if (req.type === "delivery" && !s.acceptDelivery) return { error: "Delivery is not available right now." };
  if (req.type === "collection" && !s.acceptCollection) return { error: "Collection is not available right now." };
  if (req.payment === "cash" && !s.acceptCash) return { error: "Cash payment is not available." };
  if (!Array.isArray(req.lines) || req.lines.length === 0) return { error: "Your basket is empty." };

  const lines: CartLine[] = [];
  for (const l of req.lines) {
    const item = menu.find((m) => m.id === l.itemId);
    if (!item) return { error: "Something in your basket is no longer on the menu." };
    if (!item.available) return { error: `${item.name} has sold out. Please remove it from your basket.` };
    const qty = Math.max(1, Math.min(50, Math.floor(Number(l.qty) || 1)));
    let unit = item.price;
    const choices: CartLine["choices"] = [];
    for (const c of l.choices ?? []) {
      const group = item.options.find((g) => g.label === c.group);
      const choice = group?.choices.find((x) => x.label === c.label);
      if (!group || !choice) return { error: `The options for ${item.name} have changed. Please add it again.` };
      unit += choice.price;
      choices.push({ group: group.label, label: choice.label });
    }
    lines.push({ key: l.key, itemId: item.id, name: item.name, unitPrice: unit, qty, choices, note: l.note?.slice(0, 120), vatRate: item.vatRate });
  }

  const subtotal = lines.reduce((t, l) => t + l.unitPrice * l.qty, 0);
  const promo = promos.find((p) => p.active && p.code === req.promo?.trim().toUpperCase());
  const discount = promo && subtotal >= promo.minOrder ? Math.round((subtotal * promo.percent) / 100) : 0;

  let deliveryFee = 0;
  let postcode: string | undefined;
  if (req.type === "delivery") {
    const pc = parsePostcode(req.customer.postcode ?? "");
    const zone = pc ? zoneFor(pc.formatted, s.zones) : null;
    if (!pc || !zone) return { error: "We don’t deliver to that postcode." };
    if (subtotal < zone.minOrder) return { error: `The minimum order for ${zone.name} is £${(zone.minOrder / 100).toFixed(2)}.` };
    deliveryFee = zone.freeOver && subtotal >= zone.freeOver ? 0 : zone.fee;
    postcode = pc.formatted;
  }

  const tipPercent = [0, 10, 12.5, 15].includes(Number(req.tipPercent)) ? Number(req.tipPercent) : 0;
  const tip = Math.round(((subtotal - discount) * tipPercent) / 100);
  const vat = vatIncluded(lines, subtotal ? discount / subtotal : 0) + (deliveryFee ? Math.round(deliveryFee / 6) : 0);

  const c = req.customer;
  return {
    order: {
      type: req.type,
      lines,
      subtotal,
      deliveryFee,
      discount,
      tip,
      total: subtotal - discount + deliveryFee + tip,
      vat,
      promo: discount ? promo!.code : undefined,
      customer: {
        name: String(c.name ?? "").slice(0, 80),
        phone: String(c.phone ?? "").slice(0, 20),
        email: String(c.email ?? "").slice(0, 120),
        address: req.type === "delivery" ? String(c.address ?? "").slice(0, 160) : undefined,
        postcode,
      },
      allergyNote: req.allergyNote?.slice(0, 300) || undefined,
      slot: String(req.slot ?? "ASAP").slice(0, 10),
      payment: req.payment === "cash" ? "cash" : "card",
      marketingOptIn: !!req.marketingOptIn,
    },
  };
}
