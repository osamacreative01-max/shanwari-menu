import type { CartLine, DeliveryZone, OrderType, Settings } from "./types";

/** Prix en centimes vers "9,90 €". */
export const money = (cents: number) =>
  new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" }).format(cents / 100);

/** Code postal français: 5 chiffres, ex. 80000. */
export function parsePostcode(input: string) {
  const m = input.replace(/\s/g, "").match(/^(\d{5})$/);
  if (!m) return null;
  return { outward: m[1], formatted: m[1] };
}

export function zoneFor(postcode: string, zones: DeliveryZone[]) {
  const p = parsePostcode(postcode);
  if (!p) return null;
  return zones.find((z) => z.outwardCodes.map((c) => c.trim()).includes(p.outward)) ?? null;
}

/**
 * Phone number from any country: 06 12 34 56 78, +33 6 12 34 56 78,
 * 0340 1313713, +92 340 1313713, (020) 7946 0958…
 * Digits with optional +, spaces, dots, dashes and brackets; 6 to 15 digits.
 */
export function isPhone(input: string) {
  const s = input.trim();
  if (!/^\+?[\d\s().-]+$/.test(s)) return false;
  const digits = s.replace(/\D/g, "").length;
  return digits >= 6 && digits <= 15;
}

/**
 * Offres pizzas du flyer.
 * À emporter: 1 pizza achetée = 1 offerte (la moins chère de chaque paire).
 * En livraison: 2 achetées = la 3ème offerte, et 1 achetée = la 2ème à -50 %.
 */
export function pizzaDeal(cart: CartLine[], type: OrderType, enabled: boolean) {
  if (!enabled) return { discount: 0, label: "" };
  const units = cart
    .filter((l) => l.group?.startsWith("pizza"))
    .flatMap((l) => Array.from({ length: l.qty }, () => l.unitPrice))
    .sort((a, b) => b - a);
  let discount = 0;
  if (type === "collection") {
    for (let i = 1; i < units.length; i += 2) discount += units[i];
    return { discount, label: "1 pizza achetée = 1 offerte" };
  }
  let i = 0;
  for (; i + 2 < units.length; i += 3) discount += units[i + 2];
  if (units.length - i === 2) discount += Math.round(units[i + 1] / 2);
  return { discount, label: "Offre pizzas livraison" };
}

export function cartSubtotal(cart: CartLine[]) {
  return cart.reduce((s, l) => s + l.unitPrice * l.qty, 0);
}

/** VAT contained in a VAT-inclusive price. */
export function vatIncluded(cart: CartLine[], discountRatio = 0) {
  return Math.round(
    cart.reduce((s, l) => {
      const gross = l.unitPrice * l.qty * (1 - discountRatio);
      return s + (gross * l.vatRate) / (100 + l.vatRate);
    }, 0),
  );
}

export const DAYS = ["Dimanche", "Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"];

/** The restaurant is in Amiens: opening hours are Paris time, whatever clock the server (UTC on Vercel) or the phone uses. */
export const RESTAURANT_TZ = "Europe/Paris";

/**
 * Paris wall-clock time as a Date whose getDay/getHours/getMinutes read Paris values.
 * Only for comparing against opening hours; never store it.
 */
export function restaurantNow(at: Date | number = Date.now()) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: RESTAURANT_TZ,
    year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23",
  }).formatToParts(new Date(at));
  const n = (t: string) => Number(parts.find((p) => p.type === t)?.value);
  return new Date(n("year"), n("month") - 1, n("day"), n("hour"), n("minute"), n("second"));
}

/** Minutes since midnight, Paris time. */
export const restaurantMinutes = (at: Date | number = Date.now()) => {
  const d = restaurantNow(at);
  return d.getHours() * 60 + d.getMinutes();
};

export function todayHours(settings: Settings, now = restaurantNow()) {
  return settings.hours.find((h) => h.day === DAYS[now.getDay()]);
}

export function isOpenNow(settings: Settings, now = restaurantNow()) {
  const h = todayHours(settings, now);
  if (!h || h.closed) return false;
  const mins = now.getHours() * 60 + now.getMinutes();
  const [oh, om] = h.open.split(":").map(Number);
  const [ch, cm] = h.close.split(":").map(Number);
  return mins >= oh * 60 + om && mins < ch * 60 + cm;
}

/** 15-minute slots for the rest of today, starting after prep time. */
export function timeSlots(settings: Settings, minutesAhead: number, now = restaurantNow()) {
  const h = todayHours(settings, now);
  if (!h || h.closed) return [];
  const [ch, cm] = h.close.split(":").map(Number);
  const [oh, om] = h.open.split(":").map(Number);
  const close = ch * 60 + cm;
  let t = Math.max(now.getHours() * 60 + now.getMinutes() + minutesAhead, oh * 60 + om + minutesAhead);
  t = Math.ceil(t / 15) * 15;
  const out: string[] = [];
  for (; t <= close; t += 15) out.push(`${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`);
  return out;
}

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");
