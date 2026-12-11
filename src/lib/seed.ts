import type { Allergen, Category, Dietary, MenuItem, OptionGroup, Promo, Settings } from "./types";

/*
 * Carte Watan Grill (flyer 2026). Prix en centimes, TTC.
 * Les allergènes sont une première base à partir des ingrédients du flyer:
 * le restaurant doit les vérifier dans le tableau de bord.
 */

const IMG = "/img/watan";

const SAUCES = ["Algérienne", "Biggy", "Mayonnaise", "Blanche", "Ketchup", "Andalouse", "Chilli thaï", "Poivre", "Curry", "Barbecue", "Américaine"];
const VIANDES = ["Steak haché", "Poulet", "Kebab", "Cordon bleu", "Nuggets", "Merguez", "Tenders"];
const SUPPLEMENTS = ["Lardons", "Bacon", "Tomate", "Oignon", "Poivron", "Champignon", "Olives", "Mozzarella", "Raclette", "Cheddar", "Chèvre", "Boursin"];

const slug = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/œ/g, "oe").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

const group = (label: string, choices: [string, number][], required = true, multi = false): OptionGroup => ({
  id: slug(label),
  label,
  required,
  multi,
  choices: choices.map(([l, price]) => ({ id: slug(l), label: l, price })),
});

const sauce = (multi = false) => group(multi ? "Sauces" : "Sauce", SAUCES.map((s) => [s, 0]), !multi, multi);
const formule = group("Formule", [["Seul", 0], ["Menu (frites + boisson)", 200]]);

const pizzaOptions: OptionGroup[] = [group("Taille", [["Junior", 0], ["Senior", 760], ["Mega", 1360]])];
const burgerOptions: OptionGroup[] = [formule, sauce()];
const sandwichOptions: OptionGroup[] = [group("Pain", [["Pain maison", 0], ["Galette", 0]]), formule, sauce()];
const tacosOptions: OptionGroup[] = [
  group("Taille", [["S (1 viande)", 0], ["M (2 viandes)", 100], ["L (3 viandes)", 200]]),
  group("Viandes", VIANDES.map((v) => [v, 0]), true, true),
  sauce(true),
  group("Suppléments", SUPPLEMENTS.map((v) => [v, 100]), false, true),
  group("Gratiné", [["Gratiné", 300]], false, true),
];
const portion = (small = "x6", big = "x12", extra: number) => [group("Quantité", [[small, 0], [big, extra]])];

type Seed = {
  name: string;
  cat: string;
  desc: string;
  price: number;
  img?: string;
  options?: OptionGroup[];
  allergens?: Allergen[];
  dietary?: Dietary[];
  vat?: number;
  featured?: boolean;
  id?: string;
};

const item = (s: Seed): MenuItem => ({
  id: s.id ?? slug(s.name),
  categoryId: s.cat,
  name: s.name,
  description: s.desc,
  price: s.price,
  vatRate: s.vat ?? 10,
  allergens: s.allergens ?? [],
  dietary: s.dietary ?? [],
  image: s.img ?? "",
  options: s.options ?? [],
  available: true,
  featured: !!s.featured,
});

/** Allergènes déduits des ingrédients. */
function pizzaAllergens(desc: string): Allergen[] {
  const d = desc.toLowerCase();
  const a = new Set<Allergen>(["Gluten", "Lait"]);
  if (/œuf/.test(d)) a.add("Œufs");
  if (/thon|anchois|saumon/.test(d)) a.add("Poissons");
  if (/fruits de mer/.test(d)) (["Crustacés", "Mollusques", "Poissons"] as Allergen[]).forEach((x) => a.add(x));
  if (/pistache|amande|nutella/.test(d)) a.add("Fruits à coque");
  if (/nutella/.test(d)) a.add("Soja");
  if (/pesto/.test(d)) a.add("Fruits à coque");
  return [...a];
}

const PIZZA = 990; // Junior

const pizza = (name: string, cat: string, desc: string, extra: Partial<Seed> = {}) =>
  item({ name, cat, desc, price: PIZZA, img: `${IMG}/pizza.png`, options: pizzaOptions, allergens: pizzaAllergens(`${name} ${desc}`), ...extra });

const veg: Dietary[] = ["Végétarien"];
const spicy: Dietary[] = ["Épicé"];

export const seedCategories: Category[] = [
  { id: "pizzas-tomate", name: "Pizzas base tomate", sort: 1 },
  { id: "pizzas-creme", name: "Pizzas base crème fraîche", sort: 2 },
  { id: "pizzas-speciales", name: "Nos pizzas spéciales", sort: 3 },
  { id: "burgers", name: "Burgers", sort: 4 },
  { id: "sandwichs", name: "Sandwichs", sort: 5 },
  { id: "tacos", name: "Tacos", sort: 6 },
  { id: "crousty", name: "Crousty", sort: 7 },
  { id: "pates", name: "Pâtes", sort: 8 },
  { id: "salades", name: "Salades", sort: 9 },
  { id: "tex-mex", name: "Tex Mex", sort: 10 },
  { id: "menus", name: "Menus", sort: 11 },
  { id: "desserts", name: "Desserts", sort: 12 },
  { id: "boissons", name: "Boissons et milkshakes", sort: 13 },
];

export const seedMenu: MenuItem[] = [
  /* ---------- pizzas base tomate ---------- */
  pizza("Margherita", "pizzas-tomate", "Tomate, mozzarella, olives, origan", { dietary: veg, featured: true }),
  pizza("Reine", "pizzas-tomate", "Tomate, mozzarella, jambon, champignons"),
  pizza("Napolitaine", "pizzas-tomate", "Tomate, mozzarella, anchois, câpres, olives"),
  pizza("Calzone", "pizzas-tomate", "Tomate, mozzarella, viande hachée ou thon, épaule, œuf et champignons"),
  pizza("Neptune", "pizzas-tomate", "Tomate, mozzarella, thon, olives, oignons, œuf"),
  pizza("Orientale", "pizzas-tomate", "Tomate, mozzarella, merguez, poivrons, oignons, œuf, olives", { featured: true }),
  pizza("Végétarienne", "pizzas-tomate", "Mozzarella, champignons, oignons, artichauts, poivrons, olives, tomates confites", { dietary: veg }),
  pizza("Régina", "pizzas-tomate", "Tomate, mozzarella, jambon, champignons, œuf"),
  pizza("Campionne", "pizzas-tomate", "Tomate, mozzarella, champignons, viande hachée, œuf"),
  pizza("4 Fromages", "pizzas-tomate", "Tomate, mozzarella, bleu, chèvre, brie, parmesan", { dietary: veg }),
  pizza("3 Jambons", "pizzas-tomate", "Tomate, mozzarella, épaule, chorizo, lardons"),
  pizza("Hawaïenne", "pizzas-tomate", "Tomate, mozzarella, ananas, jambon"),
  pizza("Fruits de mer", "pizzas-tomate", "Tomate, mozzarella, cocktail de fruits de mer, ail, persil"),
  pizza("Mexicaine", "pizzas-tomate", "Tomate, mozzarella, viande hachée, merguez, oignons, poivrons, œuf", { dietary: spicy }),
  pizza("4 Saisons", "pizzas-tomate", "Tomate, mozzarella, champignons, poivrons, jambon, artichauts, olives"),
  pizza("Américaine", "pizzas-tomate", "Tomate, mozzarella, boursin, viande hachée, pomme de terre, œuf"),
  pizza("Texas", "pizzas-tomate", "Tomate, mozzarella, champignons, merguez, chorizo, œuf"),
  pizza("Maroilles", "pizzas-tomate", "Tomate, mozzarella, jambon, pomme de terre, oignons rouges, fromage maroilles"),
  pizza("Chicken", "pizzas-tomate", "Tomate, mozzarella, poulet, pomme de terre"),
  pizza("Kebab", "pizzas-tomate", "Tomate, mozzarella, viande de kebab, poivrons", { featured: true }),
  pizza("Bani", "pizzas-tomate", "Tomate, mozzarella, poulet, viande hachée, merguez"),
  pizza("Carnivore", "pizzas-tomate", "Tomate, mozzarella, viande hachée, merguez, poulet, jambon, œuf"),
  pizza("Andiamo", "pizzas-tomate", "Tomate, crème fraîche, cocktail de fruits de mer, saumon fumé, persil"),
  pizza("Spicy", "pizzas-tomate", "Tomate, mozzarella, poulet, chorizo, jalapeños", { dietary: spicy }),
  pizza("Pizza Cheese", "pizzas-tomate", "Tomate, viande hachée, poulet, cheddar"),
  pizza("Forestière", "pizzas-tomate", "Tomate, mozzarella, viande hachée ou jambon, bacon, chèvre", { id: "forestiere-tomate" }),

  /* ---------- pizzas base crème fraîche ---------- */
  pizza("Forestière", "pizzas-creme", "Mozzarella, lardons, champignons, bacon, oignons", { id: "forestiere-creme" }),
  pizza("Rimini", "pizzas-creme", "Mozzarella, bleu, chèvre, parmesan, brie", { dietary: veg }),
  pizza("Pêcheur", "pizzas-creme", "Mozzarella, thon, chèvre, oignons"),
  pizza("Raclette", "pizzas-creme", "Mozzarella, jambon, fromage à raclette, pomme de terre"),
  pizza("Diva", "pizzas-creme", "Mozzarella, fromage, champignons, poulet"),
  pizza("Reblochon", "pizzas-creme", "Mozzarella, pommes de terre, lardons, fromage reblochon"),
  pizza("Miel", "pizzas-creme", "Mozzarella, chèvre, miel", { dietary: veg }),
  pizza("Paysanne", "pizzas-creme", "Mozzarella, jambon, champignons, œuf"),
  pizza("Colorado", "pizzas-creme", "Mozzarella, poulet, pommes de terre"),
  pizza("Savoyarde", "pizzas-creme", "Mozzarella, pommes de terre, lardons, oignons"),
  pizza("Tartiflette", "pizzas-creme", "Mozzarella, pommes de terre, poulet, tartiflette"),
  pizza("Boulangère", "pizzas-creme", "Mozzarella, bleu, chèvre, parmesan, brie, viande hachée"),
  pizza("Venezia", "pizzas-creme", "Mozzarella, saumon fumé, citron, pommes de terre"),
  pizza("Cannibale", "pizzas-creme", "Mozzarella, lardons, jambon, viande hachée, merguez, œuf"),
  pizza("Chèvre figue", "pizzas-creme", "Mozzarella, chèvre, figue", { dietary: veg }),

  /* ---------- pizzas spéciales ---------- */
  pizza("Indiana", "pizzas-speciales", "Sauce curry, poulet, pommes de terre, oignons"),
  pizza("Capricieuse", "pizzas-speciales", "Sauce barbecue, viande hachée ou poulet, oignons, œuf"),
  pizza("Pesto", "pizzas-speciales", "Crème fraîche, sauce pesto, mozzarella, poivrons, chèvre, tomates confites, origan"),
  pizza("Samouraï", "pizzas-speciales", "Crème fraîche, poulet tikka, champignons, sauce samouraï", { dietary: spicy }),
  pizza("Dolce Vita", "pizzas-speciales", "Crème fraîche, mozzarella, chicken, cheddar, jalapeños", { dietary: spicy }),
  pizza("Pizza Fromagère", "pizzas-speciales", "Sauce fromagère, champignons, et au choix viande hachée, merguez, jambon ou poulet"),
  pizza("Pizza Nutella", "pizzas-speciales", "Nutella, pistaches ou amandes", { dietary: veg }),

  /* ---------- burgers ---------- */
  item({ name: "Cheese Burger", cat: "burgers", desc: "Steak, cheese, crudités et sauce au choix", price: 690, img: `${IMG}/burger-cheese.png`, options: burgerOptions, allergens: ["Gluten", "Lait", "Sésame"], featured: true }),
  item({ name: "Double Cheese Burger", cat: "burgers", desc: "Deux steaks, double cheese, crudités et sauce au choix", price: 790, img: `${IMG}/burger-double.png`, options: burgerOptions, allergens: ["Gluten", "Lait", "Sésame"] }),
  item({ name: "Fish Burger", cat: "burgers", desc: "Poisson pané, cheese, crudités et sauce au choix", price: 690, img: `${IMG}/burger-fish.png`, options: burgerOptions, allergens: ["Gluten", "Lait", "Poissons", "Sésame"] }),
  item({ name: "Veggie Burger", cat: "burgers", desc: "Galette végétarienne, cheese, crudités et sauce au choix", price: 690, img: `${IMG}/burger-veggie.png`, options: burgerOptions, allergens: ["Gluten", "Lait", "Sésame"], dietary: veg }),
  item({ name: "Chicken Burger", cat: "burgers", desc: "Poulet croustillant, cheese, crudités et sauce au choix", price: 690, img: `${IMG}/burger-chicken.png`, options: burgerOptions, allergens: ["Gluten", "Lait", "Sésame"] }),
  item({ name: "Smash Burger", cat: "burgers", desc: "Steak smashé, cheese fondu, crudités et sauce au choix", price: 790, img: `${IMG}/burger-smash.png`, options: burgerOptions, allergens: ["Gluten", "Lait", "Sésame"], featured: true }),

  /* ---------- sandwichs ---------- */
  item({ name: "Red Chicken", cat: "sandwichs", desc: "Poulet mariné épicé, fromage, crudités et sauce au choix, en pain maison ou galette", price: 790, img: `${IMG}/sandwich-red-chicken.png`, options: sandwichOptions, allergens: ["Gluten", "Lait"], dietary: spicy, featured: true }),
  item({ name: "Chicken Spécial", cat: "sandwichs", desc: "Poulet grillé, fromage, crudités et sauce au choix, en pain maison ou galette", price: 790, img: `${IMG}/sandwich-chicken-special.png`, options: sandwichOptions, allergens: ["Gluten", "Lait"] }),
  item({ name: "Sandwich Kebab", cat: "sandwichs", desc: "Viande kebab, fromage, crudités et sauce au choix, en pain maison ou galette", price: 790, img: `${IMG}/sandwich-kebab.png`, options: sandwichOptions, allergens: ["Gluten", "Lait"] }),
  item({ name: "Sandwich Steak", cat: "sandwichs", desc: "Steaks hachés, fromage, crudités et sauce au choix, en pain maison ou galette", price: 790, img: `${IMG}/sandwich-steak.png`, options: sandwichOptions, allergens: ["Gluten", "Lait"] }),

  /* ---------- tacos ---------- */
  item({ name: "Tacos", cat: "tacos", desc: "Garni de frites et de notre sauce fromagère. Choisis ta taille, tes viandes et tes sauces.", price: 690, img: `${IMG}/tacos.png`, options: tacosOptions, allergens: ["Gluten", "Lait"], featured: true }),

  /* ---------- crousty ---------- */
  item({ name: "Spicy Crousty", cat: "crousty", desc: "Riz, tenders de poulet croustillants, sauce épicée et oignons frits", price: 650, img: `${IMG}/tenders.png`, options: [group("Taille", [["S", 0], ["M", 150]])], allergens: ["Gluten"], dietary: spicy }),
  item({ name: "Sweet Crousty", cat: "crousty", desc: "Riz, tenders de poulet croustillants, sauce sucrée et oignons frits", price: 650, img: `${IMG}/tenders.png`, options: [group("Taille", [["S", 0], ["M", 150]])], allergens: ["Gluten"] }),

  /* ---------- pâtes ---------- */
  item({ name: "Pâtes Bolognaise", cat: "pates", desc: "Sauce tomate, viande hachée, fromage parmesan", price: 990, img: `${IMG}/pates.png`, allergens: ["Gluten", "Lait"] }),
  item({ name: "Pâtes Carbonara", cat: "pates", desc: "Crème fraîche, jambon, lardons, fromage parmesan, œuf", price: 990, img: `${IMG}/pates.png`, allergens: ["Gluten", "Lait", "Œufs"] }),
  item({ name: "Pâtes 4 Fromages", cat: "pates", desc: "Crème fraîche, brie, bleu, fromage, parmesan", price: 990, img: `${IMG}/pates.png`, allergens: ["Gluten", "Lait"], dietary: veg }),
  item({ name: "Pâtes Poulet curry", cat: "pates", desc: "Crème fraîche, sauce curry, poulet, parmesan", price: 990, img: `${IMG}/pates.png`, allergens: ["Gluten", "Lait"] }),

  /* ---------- salades ---------- */
  item({ name: "Salade César", cat: "salades", desc: "Salade, tomate, maïs, tenders de poulet, olives", price: 990, img: `${IMG}/salade.png`, allergens: ["Gluten"] }),
  item({ name: "Salade Norvégienne", cat: "salades", desc: "Salade, tomate, maïs, saumon fumé, olives", price: 990, img: `${IMG}/salade.png`, allergens: ["Poissons"] }),

  /* ---------- tex mex ---------- */
  item({ name: "Frites", cat: "tex-mex", desc: "Portion de frites", price: 190, img: `${IMG}/frites-portion.png`, dietary: veg }),
  item({ name: "Potatoes", cat: "tex-mex", desc: "Portion de potatoes épicées", price: 220, img: `${IMG}/potatoes.png`, dietary: veg }),
  item({ name: "Frites cheddar", cat: "tex-mex", desc: "Portion de frites nappées de cheddar fondu", price: 250, img: `${IMG}/frites.png`, allergens: ["Lait"], dietary: veg }),
  item({ name: "Frites cheddar bacon", cat: "tex-mex", desc: "Portion de frites, cheddar fondu et bacon", price: 350, img: `${IMG}/frites.png`, allergens: ["Lait"] }),
  item({ name: "Tenders", cat: "tex-mex", desc: "Filets de poulet panés et croustillants", price: 790, img: `${IMG}/tenders.png`, options: portion("x6", "x12", 500), allergens: ["Gluten"], featured: true }),
  item({ name: "Wings", cat: "tex-mex", desc: "Ailes de poulet croustillantes", price: 690, img: `${IMG}/wings.png`, options: portion("x6", "x12", 400), allergens: ["Gluten"] }),
  item({ name: "Nuggets", cat: "tex-mex", desc: "Nuggets de poulet", price: 490, img: `${IMG}/nuggets.png`, options: portion("x6", "x12", 400), allergens: ["Gluten"] }),
  item({ name: "Mozza sticks", cat: "tex-mex", desc: "Bâtonnets de mozzarella panés", price: 490, img: `${IMG}/mozza-sticks.png`, options: portion("x6", "x12", 400), allergens: ["Gluten", "Lait"], dietary: veg }),
  item({ name: "Onion rings", cat: "tex-mex", desc: "Rondelles d’oignon panées", price: 490, img: `${IMG}/onion-rings.png`, options: portion("x6", "x12", 400), allergens: ["Gluten"], dietary: veg }),
  item({ name: "Calamars", cat: "tex-mex", desc: "Beignets de calamar", price: 490, img: `${IMG}/calamar.png`, options: portion("x6", "x12", 400), allergens: ["Gluten", "Mollusques"] }),

  /* ---------- menus ---------- */
  item({
    name: "Menu étudiant",
    cat: "menus",
    desc: "Burger, frites et boisson 33 cl, ou tacos et boisson 33 cl",
    price: 750,
    img: `${IMG}/bucket.png`,
    options: [group("Au choix", [["Burger + frites + boisson 33 cl", 0], ["Tacos + boisson 33 cl", 0]]), sauce()],
    allergens: ["Gluten", "Lait"],
  }),

  /* ---------- desserts ---------- */
  item({ name: "Tarte aux Daims", cat: "desserts", desc: "Tarte au caramel croquant et chocolat", price: 350, allergens: ["Gluten", "Lait", "Œufs", "Fruits à coque", "Soja"] }),
  item({ name: "Tiramisu", cat: "desserts", desc: "Tiramisu au café", price: 350, allergens: ["Gluten", "Lait", "Œufs"] }),
  item({ name: "Häagen-Dazs 100 ml", cat: "desserts", desc: "Pot de glace, parfum selon disponibilité", price: 350, allergens: ["Lait", "Œufs"] }),

  /* ---------- boissons ---------- */
  item({ name: "Canette 33 cl", cat: "boissons", desc: "Soda au choix selon disponibilité", price: 150, vat: 5.5 }),
  item({ name: "Red Bull", cat: "boissons", desc: "Canette 25 cl", price: 220, vat: 5.5 }),
  item({ name: "Bouteille 1,25 l", cat: "boissons", desc: "Soda au choix selon disponibilité", price: 300, vat: 5.5 }),
  item({
    name: "Milkshake",
    cat: "boissons",
    desc: "Vanille, banane, fraise, Oreo ou Kinder Bueno",
    price: 390,
    img: "/img/shake-cookie.jpg",
    options: [group("Parfum", [["Vanille", 0], ["Banane", 0], ["Fraise", 0], ["Oreo", 0], ["Kinder Bueno", 0]])],
    allergens: ["Lait"],
  }),
];

const day = (d: string, open = "11:00", close = "23:00", closed = false) => ({ day: d, open, close, closed });

export const seedSettings: Settings = {
  name: "Watan Grill",
  tagline: "Cuisine traditionnelle",
  area: "Amiens",
  address: "41 rue Frédéric Petit, 80000 Amiens",
  phone: "03 22 41 63 42",
  email: "",
  hours: [day("Lundi"), day("Mardi"), day("Mercredi"), day("Jeudi"), day("Vendredi"), day("Samedi"), day("Dimanche")],
  busy: false,
  demoAlwaysOpen: true,
  acceptDelivery: true,
  acceptCollection: true,
  acceptCash: true,
  prepMinutes: 20,
  deliveryMinutes: 35,
  zones: [{ id: "amiens", name: "Amiens", outwardCodes: ["80000", "80080", "80090"], fee: 0, minOrder: 0 }],
  heroTitle: "Pizzas, burgers, tacos et sandwichs à Amiens",
  heroText: "Croquez, kiffez, recommencez ! Livraison gratuite à Amiens, 7 jours sur 7.",
  banner: "Livraison gratuite à Amiens · 7j/7",
  pizzaDeals: true,
};

export const seedPromos: Promo[] = [{ code: "BIENVENUE10", percent: 10, active: false, minOrder: 1500 }];
