import type { CartLine, DeliveryZone, Settings } from "./types";

export const gbp = (pence: number) =>
  new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP" }).format(pence / 100);

/** Full UK postcode, e.g. "M4 1HN", "SW1A 1AA". */
const UK_POSTCODE = /^([A-Z]{1,2}\d[A-Z\d]?)\s*(\d[A-Z]{2})$/i;

export function parsePostcode(input: string) {
  const m = input.trim().toUpperCase().match(UK_POSTCODE);
  if (!m) return null;
  return { outward: m[1], formatted: `${m[1]} ${m[2]}` };
}

export function zoneFor(postcode: string, zones: DeliveryZone[]) {
  const p = parsePostcode(postcode);
  if (!p) return null;
  return zones.find((z) => z.outwardCodes.map((c) => c.toUpperCase()).includes(p.outward)) ?? null;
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

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export function todayHours(settings: Settings, now = new Date()) {
  return settings.hours.find((h) => h.day === DAYS[now.getDay()]);
}

export function isOpenNow(settings: Settings, now = new Date()) {
  const h = todayHours(settings, now);
  if (!h || h.closed) return false;
  const mins = now.getHours() * 60 + now.getMinutes();
  const [oh, om] = h.open.split(":").map(Number);
  const [ch, cm] = h.close.split(":").map(Number);
  return mins >= oh * 60 + om && mins < ch * 60 + cm;
}

/** 15-minute slots for the rest of today, starting after prep time. */
export function timeSlots(settings: Settings, minutesAhead: number, now = new Date()) {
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
