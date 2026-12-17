import "server-only";
import type { CartLine, Order, OrderType } from "@/lib/types";
import { isOpenNow, isPhone, money, parsePostcode, pizzaDeal, vatIncluded, zoneFor } from "@/lib/utils";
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
  dineIn?: boolean; // eaten on site: counter orders, or a QR code on a table
  table?: string; // table number from the QR code
};

/**
 * Re-prices an order from the live menu so a customer can't change prices in
 * the browser. Returns the order to store, or an error message.
 */
export function priceOrder(req: OrderRequest, site: SiteData, opts: { counter?: boolean } = {}): { order?: Omit<Order, "id" | "number" | "createdAt" | "status">; error?: string } {
  const { settings: s, menu, promos } = site;
  // Counter orders are taken by staff in the shop: no opening-hours, pause or online-payment checks.
  const counter = !!opts.counter;
  if (counter) {
    if (req.type !== "collection") return { error: "Counter orders are sur place or à emporter." };
  } else if (s.busy) return { error: "La cuisine est en plein rush et a mis les commandes en pause. Réessayez dans quelques minutes." };
  else if (!s.demoAlwaysOpen && !isOpenNow(s)) return { error: "Nous sommes fermés pour le moment." };
  else if (req.type === "delivery" && !s.acceptDelivery) return { error: "La livraison n’est pas disponible pour le moment." };
  else if (req.type === "collection" && !s.acceptCollection) return { error: "La vente à emporter n’est pas disponible pour le moment." };
  else if (req.payment === "card" && !process.env.STRIPE_SECRET_KEY) return { error: "Le paiement en ligne n’est pas encore disponible. Payez à la livraison ou au retrait." };
  else if (req.payment === "cash" && !s.acceptCash) return { error: "Le paiement en espèces n’est pas disponible." };
  if (!Array.isArray(req.lines) || req.lines.length === 0) return { error: "Votre panier est vide." };
  // A table order comes from a QR code in the shop: the phone is optional there.
  const table = req.dineIn ? String(req.table ?? "").trim().slice(0, 10) : "";
  if (!counter && req.dineIn && !/^[A-Za-z0-9-]{1,10}$/.test(table)) return { error: "Table inconnue. Scannez à nouveau le QR code de votre table." };
  const phone = String(req.customer?.phone ?? "").trim();
  if ((!(counter || req.dineIn) || phone) && !isPhone(phone)) return { error: "Indiquez un numéro de téléphone valide." };

  const lines: CartLine[] = [];
  for (const l of req.lines) {
    const item = menu.find((m) => m.id === l.itemId);
    if (!item) return { error: "Un article de votre panier n’est plus à la carte." };
    if (!item.available) return { error: `${item.name} est épuisé. Retirez-le de votre panier.` };
    const qty = Math.max(1, Math.min(50, Math.floor(Number(l.qty) || 1)));
    let unit = item.price;
    const choices: CartLine["choices"] = [];
    for (const c of l.choices ?? []) {
      const group = item.options.find((g) => g.label === c.group);
      const choice = group?.choices.find((x) => x.label === c.label);
      if (!group || !choice) return { error: `Les options de ${item.name} ont changé. Ajoutez-le à nouveau.` };
      unit += choice.price;
      choices.push({ group: group.label, label: choice.label });
    }
    const missing = item.options.find((g) => g.required && !choices.some((c) => c.group === g.label));
    if (missing) return { error: `Choisissez « ${missing.label} » pour ${item.name}.` };
    lines.push({ key: l.key, itemId: item.id, name: item.name, unitPrice: unit, qty, choices, note: l.note?.slice(0, 120), vatRate: item.vatRate, group: item.categoryId });
  }

  const subtotal = lines.reduce((t, l) => t + l.unitPrice * l.qty, 0);
  const deal = pizzaDeal(lines, req.type, s.pizzaDeals && !req.dineIn).discount; // flyer deals are for take-away and delivery
  const afterDeal = subtotal - deal;
  const promo = promos.find((p) => p.active && p.code === req.promo?.trim().toUpperCase());
  const discount = deal + (promo && afterDeal >= promo.minOrder ? Math.round((afterDeal * promo.percent) / 100) : 0);

  let deliveryFee = 0;
  let postcode: string | undefined;
  if (req.type === "delivery") {
    const pc = parsePostcode(req.customer.postcode ?? "");
    const zone = pc ? zoneFor(pc.formatted, s.zones) : null;
    if (!pc || !zone) return { error: "Nous ne livrons pas ce code postal." };
    if (subtotal < zone.minOrder) return { error: `Le minimum de commande pour ${zone.name} est de ${money(zone.minOrder)}.` };
    deliveryFee = zone.freeOver && subtotal >= zone.freeOver ? 0 : zone.fee;
    postcode = pc.formatted;
  }

  const tipPercent = [0, 10, 12.5, 15].includes(Number(req.tipPercent)) ? Number(req.tipPercent) : 0;
  const tip = Math.round(((subtotal - discount) * tipPercent) / 100);
  const vat = vatIncluded(lines, subtotal ? discount / subtotal : 0) + (deliveryFee ? Math.round(deliveryFee / 11) : 0);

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
      promo: discount > deal ? promo!.code : undefined,
      dealDiscount: deal || undefined,
      customer: {
        name: String(c.name ?? "").slice(0, 80),
        phone: String(c.phone ?? "").slice(0, 20),
        email: String(c.email ?? "").slice(0, 120),
        address: req.type === "delivery" ? String(c.address ?? "").slice(0, 160) : undefined,
        postcode,
      },
      allergyNote: req.allergyNote?.slice(0, 300) || undefined,
      dineIn: req.dineIn && req.type === "collection" ? true : undefined,
      table: table || undefined,
      source: counter ? "counter" : req.dineIn ? "table" : "online",
      slot: String(req.slot ?? "ASAP").slice(0, 10),
      payment: req.payment === "cash" ? "cash" : "card",
      marketingOptIn: !!req.marketingOptIn,
    },
  };
}
