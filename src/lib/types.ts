/** Les 14 allergènes à déclarer (règlement européen INCO n° 1169/2011). */
export const ALLERGENS = [
  "Céleri",
  "Gluten",
  "Crustacés",
  "Œufs",
  "Poissons",
  "Lupin",
  "Lait",
  "Mollusques",
  "Moutarde",
  "Fruits à coque",
  "Arachides",
  "Sésame",
  "Soja",
  "Sulfites",
] as const;
export type Allergen = (typeof ALLERGENS)[number];

export const DIETARY = ["Halal", "Végétarien", "Vegan", "Sans gluten", "Épicé"] as const;
export type Dietary = (typeof DIETARY)[number];

export type OptionChoice = { id: string; label: string; price: number /* centimes */ };
export type OptionGroup = {
  id: string;
  label: string;
  required: boolean;
  multi: boolean;
  choices: OptionChoice[];
};

export type Category = { id: string; name: string; sort: number };

export type MenuItem = {
  id: string;
  categoryId: string;
  name: string;
  description: string;
  price: number; // centimes, TTC
  vatRate: number; // TVA en %: 10 pour la restauration, 5.5 pour les boissons fermées, 20 pour l’alcool
  allergens: Allergen[];
  dietary: Dietary[];
  image: string; // photo path or URL
  options: OptionGroup[];
  available: boolean; // false = sold out ("86'd")
  featured: boolean;
  calories?: number;
  ageRestricted?: boolean; // alcool
};

export type CartLine = {
  key: string;
  itemId: string;
  name: string;
  unitPrice: number; // centimes, options comprises
  qty: number;
  choices: { group: string; label: string }[];
  note?: string;
  vatRate: number;
  group?: string; // catégorie du plat, pour les offres
};

export type OrderType = "delivery" | "collection";
export type OrderStatus = "new" | "accepted" | "preparing" | "ready" | "out" | "completed" | "rejected";

export type Order = {
  id: string;
  number: number;
  createdAt: number;
  type: OrderType;
  status: OrderStatus;
  lines: CartLine[];
  subtotal: number;
  deliveryFee: number;
  discount: number;
  dealDiscount?: number; // offres pizzas
  tip: number;
  total: number;
  vat: number;
  promo?: string;
  customer: {
    name: string;
    phone: string;
    email: string;
    address?: string;
    postcode?: string;
  };
  allergyNote?: string;
  userId?: string; // Clerk user who placed it, when signed in
  feedback?: { rating: number; comment?: string; at: number; public?: boolean }; // left by the customer after the order; public = owner chose to show it on the home page
  source?: "online" | "counter" | "table"; // counter = taken by staff in the shop; table = QR code on a table
  dineIn?: boolean; // counter order eaten on site (sur place)
  table?: string; // table number, for sur place
  paid?: boolean; // counter: money taken (cash or card terminal)
  receiptPrints?: number; // how many times the customer receipt was printed (2nd and later say DUPLICATA)
  receiptCode?: string; // server-signed code printed on the receipt; sent to the dashboard only, never stored
  phoneKey?: string; // last 9 digits of the phone, to spot repeated orders
  ipKey?: string; // hashed network address, to spot repeated orders (never the address itself)
  slot: string; // "ASAP" or "18:30"
  payment: "card" | "cash";
  marketingOptIn: boolean;
};

/** Someone who can open the dashboard. Owners see everything; staff see live and counter orders. */
export type TeamRole = "owner" | "staff" | "kitchen";
export type TeamMember = { email: string; role: TeamRole; name?: string };

/** Dashboard pages an owner can open to staff or the kitchen login. Team stays owner-only. */
export const SECTIONS = ["orders", "counter", "menu", "hours", "content", "promos", "reports", "customers", "feedback", "tables"] as const;
export type Section = (typeof SECTIONS)[number];
export type RoleAccess = Record<"staff" | "kitchen", Section[]>;
export const DEFAULT_ACCESS: RoleAccess = { staff: ["orders", "counter"], kitchen: ["orders"] };

export type DeliveryZone = {
  id: string;
  name: string;
  outwardCodes: string[]; // codes postaux livrés, ex. 80000, 80080
  fee: number;
  minOrder: number;
  freeOver?: number;
};

export type DayHours = { day: string; open: string; close: string; closed: boolean };

export type Promo = { code: string; percent: number; active: boolean; minOrder: number };

export type Settings = {
  name: string;
  tagline: string;
  area: string;
  email: string;
  hours: DayHours[];
  busy: boolean; // pause new orders
  demoAlwaysOpen: boolean; // sample only: take orders outside opening hours
  acceptDelivery: boolean;
  acceptCollection: boolean;
  acceptCash: boolean;
  prepMinutes: number;
  deliveryMinutes: number;
  zones: DeliveryZone[];
  heroTitle: string;
  heroText: string;
  banner: string;
  address: string;
  phone: string;
  pizzaDeals: boolean; // offres du flyer: 1 achetée = 1 offerte à emporter, etc.
  legalName?: string; // raison sociale, for receipts and the legal page
  siret?: string;
  vatNumber?: string; // TVA intracommunautaire
};
