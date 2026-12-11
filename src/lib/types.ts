/** The 14 allergens UK law (Food Information Regulations 2014) requires us to declare. */
export const ALLERGENS = [
  "Celery",
  "Gluten",
  "Crustaceans",
  "Eggs",
  "Fish",
  "Lupin",
  "Milk",
  "Molluscs",
  "Mustard",
  "Tree nuts",
  "Peanuts",
  "Sesame",
  "Soya",
  "Sulphites",
] as const;
export type Allergen = (typeof ALLERGENS)[number];

export const DIETARY = ["Halal", "Vegetarian", "Vegan", "Gluten-free", "Spicy"] as const;
export type Dietary = (typeof DIETARY)[number];

export type OptionChoice = { id: string; label: string; price: number /* pence */ };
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
  price: number; // pence, VAT included (UK consumer prices must include VAT)
  vatRate: 0 | 5 | 20;
  allergens: Allergen[];
  dietary: Dietary[];
  image: string; // photo path or URL
  options: OptionGroup[];
  available: boolean; // false = sold out ("86'd")
  featured: boolean;
  calories?: number;
  ageRestricted?: boolean; // alcohol: Challenge 25
};

export type CartLine = {
  key: string;
  itemId: string;
  name: string;
  unitPrice: number; // pence incl. options
  qty: number;
  choices: { group: string; label: string }[];
  note?: string;
  vatRate: number;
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
  slot: string; // "ASAP" or "18:30"
  payment: "card" | "cash";
  marketingOptIn: boolean;
};

export type DeliveryZone = {
  id: string;
  name: string;
  outwardCodes: string[]; // e.g. M1, M4 — the first half of a UK postcode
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
};
