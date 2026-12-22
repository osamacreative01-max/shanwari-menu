"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { Bike, Store, ArrowRight, CalendarDays, Clock3, Phone, Gift, Percent, GraduationCap } from "lucide-react";
import { useStore } from "@/lib/store";
import { money, zoneFor, parsePostcode } from "@/lib/utils";
import { ALLERGENS } from "@/lib/types";
import HeroSlider from "@/components/site/HeroSlider";
import Photo from "@/components/site/Photo";
import Brush from "@/components/site/Brush";
import { useDialog } from "@/components/site/ItemDialog";
import Reviews from "@/components/site/Reviews";
import Faq from "@/components/site/Faq";

const CATEGORIES = [
  { id: "pizzas-tomate", title: "Pizzas", line: "Plus de 45 recettes, en Junior, Senior ou Mega.", image: "/img/watan/pizza.png" },
  { id: "burgers", title: "Burgers", line: "Cheese, double, chicken, smash… seul ou en menu.", image: "/img/watan/burger-cheese.png" },
  { id: "tacos", title: "Tacos", line: "Frites, sauce fromagère et jusqu’à 3 viandes.", image: "/img/watan/tacos.png" },
  { id: "sandwichs", title: "Sandwichs", line: "Pain maison ou galette, crudités et sauce au choix.", image: "/img/watan/sandwich-red-chicken.png" },
];

function Heading({ main, accent, light = false }: { main: string; accent: string; light?: boolean }) {
  return (
    <h2 className={`font-display text-center text-[clamp(2.8rem,6vw,4.6rem)] ${light ? "text-white" : ""}`}>
      {main} <span className="font-script text-[0.8em] font-bold text-ember">{accent}</span>
    </h2>
  );
}

function PostcodeCheck() {
  const zones = useStore((s) => s.settings.zones);
  const setType = useStore((s) => s.setOrderType);
  const [pc, setPc] = useState("");
  const [result, setResult] = useState<null | { ok: boolean; text: string }>(null);
  const check = (e: React.FormEvent) => {
    e.preventDefault();
    if (!parsePostcode(pc)) return setResult({ ok: false, text: "Indiquez un code postal à 5 chiffres, par exemple 80000." });
    const z = zoneFor(pc, zones);
    if (!z) return setResult({ ok: false, text: "Nous ne livrons pas encore ici, mais vous pouvez commander à emporter." });
    setType("delivery");
    setResult({
      ok: true,
      text: `Bonne nouvelle, on livre chez vous : livraison ${z.fee ? money(z.fee) : "gratuite"}${z.minOrder ? `, minimum ${money(z.minOrder)}` : ""}.`,
    });
  };
  return (
    <form onSubmit={check} className="mt-7" noValidate>
      <label htmlFor="pc" className="label text-white">Votre code postal</label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <input id="pc" className="field sm:max-w-[230px]" placeholder="80000" inputMode="numeric" maxLength={5} value={pc} onChange={(e) => setPc(e.target.value)} autoComplete="postal-code" />
        <button className="btn bg-ink text-white hover:bg-black">Vérifier</button>
      </div>
      {result && <p role="status" className="mt-3 rounded-xl bg-white/95 px-4 py-2.5 text-sm font-semibold text-ink">{result.text}</p>}
    </form>
  );
}

export default function Home() {
  const s = useStore((st) => st.settings);
  const menu = useStore((st) => st.menu);
  const openDish = useDialog((d) => d.open);
  const strip = menu.filter((m) => m.available && m.image && (m.featured || !m.categoryId.startsWith("pizza")));
  const student = menu.find((m) => m.id === "menu-etudiant");

  const offers = [
    { I: Gift, tag: "À emporter", title: "1 pizza achetée = 1 offerte", text: "La moins chère des deux est offerte." },
    { I: Percent, tag: "En livraison", title: "La 2ème pizza à −50 %", text: "Pour 1 pizza achetée." },
    { I: Gift, tag: "En livraison", title: "2 achetées = la 3ème offerte", text: "La moins chère des trois est offerte." },
  ];

  return (
    <>
      <HeroSlider />

      {/* NOS PRODUITS */}
      <section className="doodles py-24">
        <div className="wrap">
          <Heading main="Pizzas, burgers," accent="tacos et sandwichs" />
          <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {CATEGORIES.map((c, k) => (
              <Link
                key={c.id}
                href={`/menu#${c.id}`}
                className="reveal card-lift group flex flex-col items-center rounded-[22px] border border-line bg-white px-6 pb-8 pt-8 text-center"
                style={{ transitionDelay: `${k * 0.1}s` }}
              >
                <div className="relative aspect-square w-[86%] overflow-hidden rounded-full transition-transform duration-700 group-hover:rotate-[12deg] group-hover:scale-105">
                  <Photo src={c.image} alt={c.title} sizes="(min-width: 1024px) 20vw, 60vw" />
                </div>
                <h3 className="font-display mt-6 text-5xl">{c.title}</h3>
                <p className="mt-1 text-sm text-muted">{c.line}</p>
                <span className="btn btn-primary btn-sm mt-6">Voir les {c.title.toLowerCase()}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* NOS OFFRES */}
      {s.pizzaDeals && (
        <section id="offres" className="relative overflow-hidden bg-ink py-24 text-white">
          <div aria-hidden className="glow pointer-events-none absolute -left-40 top-10 h-[520px] w-[520px] rounded-full bg-[radial-gradient(circle,rgba(202,14,4,0.45),transparent_65%)] blur-2xl" />
          <div className="wrap relative grid items-center gap-12 lg:grid-cols-[1fr_1.1fr]">
            <div className="relative mx-auto aspect-square w-full max-w-[460px]">
              <div aria-hidden className="spin-rev absolute inset-0 rounded-full border-2 border-dashed border-white/15" />
              <div className="absolute inset-[6%]">
                <div className="spin-slow relative h-full w-full">
                  <Image src="/img/watan/pizza.png" alt="Pizza Watan Grill" fill sizes="(min-width: 1024px) 40vw, 90vw" className="object-contain drop-shadow-[0_30px_30px_rgba(0,0,0,0.6)]" />
                </div>
              </div>
              <div className="pop-in absolute right-0 top-4 grid h-28 w-28 place-items-center rounded-full bg-ember text-center shadow-xl">
                <p className="font-display text-4xl leading-none">
                  1+1
                  <span className="block text-sm tracking-wider">offerte</span>
                </p>
              </div>
            </div>
            <div>
              <p className="font-script text-3xl text-gold">Nos offres pizzas</p>
              <h2 className="font-display mt-2 text-[clamp(2.8rem,5.5vw,4.6rem)] leading-[0.95]">Plus on en prend, moins on paie</h2>
              <ul className="mt-8 grid gap-3">
                {offers.map(({ I, tag, title, text }, k) => (
                  <li key={k} className="reveal flex items-center gap-4 rounded-2xl bg-white/[0.07] p-4 ring-1 ring-white/10" style={{ transitionDelay: `${k * 0.1}s` }}>
                    <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-ember"><I className="h-6 w-6" /></span>
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-gold">{tag}</p>
                      <p className="font-display text-3xl leading-none">{title}</p>
                      <p className="text-sm text-white/70">{text}</p>
                    </div>
                  </li>
                ))}
                {student && (
                  <li className="reveal flex items-center gap-4 rounded-2xl bg-white/[0.07] p-4 ring-1 ring-white/10" style={{ transitionDelay: "0.3s" }}>
                    <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-gold text-ink"><GraduationCap className="h-6 w-6" /></span>
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-gold">Menu étudiant</p>
                      <p className="font-display text-3xl leading-none">{money(student.price)}</p>
                      <p className="text-sm text-white/70">{student.description}</p>
                    </div>
                  </li>
                )}
              </ul>
              <p className="mt-4 text-sm text-white/60">Les offres pizzas sont appliquées automatiquement dans votre panier.</p>
              <Link href="/menu" className="btn btn-primary mt-7">
                Commander <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* BRUSH + BLOB PHOTOS */}
      <section className="overflow-hidden bg-white py-24">
        <div className="wrap space-y-20">
          <div className="grid items-center gap-12 md:grid-cols-2">
            <Brush className="reveal mx-auto w-full max-w-[520px] px-10 py-16 text-center md:px-14">
              <p className="font-display text-[clamp(2.2rem,4vw,3.2rem)] text-white">Croquez, kiffez, recommencez !</p>
              <p className="mt-4 text-white/90">Des pizzas généreuses, des burgers bien garnis et des tacos qui calent, préparés à la commande au 41 rue Frédéric Petit.</p>
            </Brush>
            <div className="reveal relative mx-auto aspect-square w-full max-w-[460px]">
              <div className="absolute inset-0 translate-x-4 translate-y-4 rounded-full border-[10px] border-ember/80 [animation:blob_12s_ease-in-out_infinite]" aria-hidden />
              <div className="blob absolute inset-0">
                <Photo src="/img/watan/burger-double.png" alt="Double cheese burger" sizes="(min-width: 768px) 40vw, 90vw" />
              </div>
            </div>
          </div>
          <div className="grid items-center gap-12 md:grid-cols-2">
            <div className="reveal relative order-2 mx-auto aspect-square w-full max-w-[460px] md:order-1">
              <div className="absolute inset-0 -translate-x-4 translate-y-4 rounded-full border-[10px] border-ember/80 [animation:blob_14s_ease-in-out_infinite]" aria-hidden />
              <div className="blob absolute inset-0" style={{ animationDelay: "-4s" }}>
                <Photo src="/img/watan/bucket.png" alt="Tenders, frites et boissons" sizes="(min-width: 768px) 40vw, 90vw" />
              </div>
            </div>
            <Brush tone="peach" className="reveal order-1 mx-auto w-full max-w-[520px] px-10 py-16 text-center md:order-2 md:px-14">
              <p className="font-display text-[clamp(2.2rem,4vw,3.2rem)] text-ink">Commandez en un clic, en livraison ou à emporter</p>
              <p className="mt-4 text-ink/75">Payez à la livraison ou au retrait, en espèces ou par carte, et suivez votre commande en direct.</p>
              <Link href="/menu" className="btn btn-primary mt-7">Je commande</Link>
            </Brush>
          </div>
        </div>
      </section>

      {/* BANDE DÉFILANTE */}
      <section className="bg-paper py-20">
        <div className="wrap">
          <Heading main="Les incontournables" accent="de la maison" />
        </div>
        <div className="marquee-wrap mt-12 overflow-hidden">
          <ul className="marquee flex w-max gap-5 pl-5">
            {[...strip, ...strip].map((m, k) => (
              <li key={k} aria-hidden={k >= strip.length}>
                <button
                  onClick={() => openDish(m.id)}
                  tabIndex={k >= strip.length ? -1 : 0}
                  className="group relative block h-[300px] w-[260px] overflow-hidden rounded-[22px] text-left"
                >
                  <Photo src={m.image} alt={m.name} sizes="260px" className="zoom-img" />
                  <span className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
                  <span className="absolute inset-x-0 bottom-0 p-5 text-white">
                    <span className="font-display block text-3xl">{m.name}</span>
                    <span className="text-sm font-semibold text-gold">dès {money(m.price)}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <Reviews />

      {/* TROIS POINTS */}
      <section className="bg-white py-20">
        <div className="wrap grid gap-10 text-center md:grid-cols-3">
          {[
            { I: Bike, t: "Livraison gratuite", d: `Partout à ${s.area}, en environ ${s.deliveryMinutes} minutes.` },
            { I: CalendarDays, t: "Ouvert 7j/7", d: "En livraison ou à emporter." },
            { I: Clock3, t: `Prêt en ${s.prepMinutes} minutes`, d: "À retirer au comptoir, rue Frédéric Petit." },
          ].map(({ I, t, d }) => (
            <div key={t} className="reveal">
              <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-ember/10 text-ember"><I className="h-7 w-7" /></span>
              <h3 className="font-display mt-4 text-3xl">{t}</h3>
              <p className="mt-1 text-muted">{d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* LIVRAISON */}
      <section id="livraison" className="relative overflow-hidden bg-ember py-24 text-white">
        <div aria-hidden className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-white/10" />
        <div aria-hidden className="pointer-events-none absolute -bottom-32 left-1/3 h-80 w-80 rounded-full bg-black/10" />
        <div className="wrap relative grid items-center gap-12 lg:grid-cols-2">
          <div>
            <h2 className="font-display text-[clamp(2.8rem,5.5vw,4.4rem)]">Livraison gratuite à {s.area}</h2>
            <p className="mt-3 max-w-lg text-white/90">Entrez votre code postal pour vérifier que nous livrons chez vous.</p>
            <PostcodeCheck />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {s.zones.map((z) => (
              <div key={z.id} className="rounded-[22px] bg-white p-6 text-ink">
                <Bike className="h-7 w-7 text-ember" />
                <h3 className="font-display mt-3 text-3xl">{z.name}</h3>
                <p className="text-sm text-muted">{z.outwardCodes.join(", ")}</p>
                <dl className="mt-4 space-y-1 text-sm">
                  <div className="flex justify-between"><dt>Livraison</dt><dd className="font-bold">{z.fee ? money(z.fee) : "Gratuite"}</dd></div>
                  {z.minOrder > 0 && <div className="flex justify-between"><dt>Minimum</dt><dd className="font-bold">{money(z.minOrder)}</dd></div>}
                  {z.freeOver && <div className="flex justify-between"><dt>Gratuite dès</dt><dd className="font-bold">{money(z.freeOver)}</dd></div>}
                </dl>
              </div>
            ))}
            <div className="flex items-center gap-4 rounded-[22px] bg-ink p-6">
              <Store className="h-8 w-8 shrink-0 text-gold" />
              <p><span className="font-display block text-3xl">À emporter</span><span className="text-sm text-white/75">Prêt en {s.prepMinutes} min, {s.address || s.area}</span></p>
            </div>
            {s.phone && (
              <a href={`tel:${s.phone.replace(/\s/g, "")}`} className="flex items-center gap-4 rounded-[22px] bg-white/15 p-6 transition hover:bg-white/25 sm:col-span-2">
                <Phone className="h-8 w-8 shrink-0" />
                <p><span className="font-display block text-3xl">{s.phone}</span><span className="text-sm text-white/80">Commande aussi par téléphone</span></p>
              </a>
            )}
          </div>
        </div>
      </section>

      {/* ALLERGÈNES */}
      <section className="doodles py-24">
        <div className="wrap text-center">
          <Heading main="Les allergènes," accent="avant de payer" />
          <p className="mx-auto mt-4 max-w-xl text-muted">Chaque plat indique les 14 allergènes réglementaires. Signalez une allergie à la commande et nous vous appellerons avant de cuisiner.</p>
          <ul className="mx-auto mt-10 flex max-w-4xl flex-wrap justify-center gap-2.5">
            {ALLERGENS.map((a) => (
              <li key={a} className="rounded-full border-2 border-ember/30 bg-white px-4 py-2 text-sm font-semibold">{a}</li>
            ))}
          </ul>
          <Link href="/allergens" className="btn btn-primary mt-10">Tableau des allergènes <ArrowRight className="h-4 w-4" /></Link>
        </div>
      </section>

      <Faq />
    </>
  );
}
