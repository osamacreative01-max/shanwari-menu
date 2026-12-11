"use client";

import Link from "next/link";
import { useState } from "react";
import { Bike, Store, ArrowRight, Flame, Leaf, Clock3 } from "lucide-react";
import { useStore } from "@/lib/store";
import { gbp, zoneFor, parsePostcode } from "@/lib/utils";
import { ALLERGENS } from "@/lib/types";
import HeroSlider from "@/components/site/HeroSlider";
import Photo from "@/components/site/Photo";
import Brush from "@/components/site/Brush";
import { useDialog } from "@/components/site/ItemDialog";

const CATEGORIES = [
  { id: "pizza", title: "Pizzas", line: "Blistered crust, proper mozzarella.", image: "/img/pizza-pepperoni.jpg" },
  { id: "burgers", title: "Burgers", line: "Smashed thin, stacked high.", image: "/img/burger-classic.jpg" },
  { id: "bowls", title: "Bowls", line: "Light, bright and filling.", image: "/img/bowl.jpg" },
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
    if (!parsePostcode(pc)) return setResult({ ok: false, text: "That doesn’t look like a UK postcode. Try one like M4 1HN." });
    const z = zoneFor(pc, zones);
    if (!z) return setResult({ ok: false, text: "We don’t deliver there yet, but you can collect from the Northern Quarter." });
    setType("delivery");
    setResult({ ok: true, text: `Good news: ${gbp(z.fee)} delivery, ${gbp(z.minOrder)} minimum${z.freeOver ? `, free over ${gbp(z.freeOver)}` : ""}.` });
  };
  return (
    <form onSubmit={check} className="mt-7" noValidate>
      <label htmlFor="pc" className="label text-white">Your postcode</label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <input id="pc" className="field uppercase sm:max-w-[230px]" placeholder="M4 1HN" value={pc} onChange={(e) => setPc(e.target.value)} autoComplete="postal-code" />
        <button className="btn bg-ink text-white hover:bg-black">Check delivery</button>
      </div>
      {result && <p role="status" className="mt-3 rounded-xl bg-white/95 px-4 py-2.5 text-sm font-semibold text-ink">{result.text}</p>}
    </form>
  );
}

export default function Home() {
  const s = useStore((st) => st.settings);
  const menu = useStore((st) => st.menu);
  const openDish = useDialog((d) => d.open);
  const strip = menu.filter((m) => m.available);

  return (
    <>
      <HeroSlider />

      {/* QUALITY: three categories */}
      <section className="doodles py-24">
        <div className="wrap">
          <Heading main="Made fresh," accent="every single order" />
          <div className="mt-14 grid gap-7 md:grid-cols-3">
            {CATEGORIES.map((c, k) => (
              <Link
                key={c.id}
                href={`/menu#${c.id}`}
                className="reveal card-lift group flex flex-col items-center rounded-[22px] border border-line bg-white px-6 pb-8 pt-10 text-center"
                style={{ transitionDelay: `${k * 0.12}s` }}
              >
                <div className="relative aspect-square w-[78%] overflow-hidden rounded-full shadow-[0_24px_40px_-24px_rgba(0,0,0,0.6)] transition-transform duration-700 group-hover:rotate-[25deg] group-hover:scale-105">
                  <Photo src={c.image} alt={c.title} sizes="(min-width: 768px) 25vw, 70vw" className="scale-[1.2]" />
                </div>
                <h3 className="font-display mt-7 text-5xl">{c.title}</h3>
                <p className="mt-1 text-muted">{c.line}</p>
                <span className="btn btn-primary btn-sm mt-6">Order {c.title.toLowerCase()}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* TWO BIG MOVING PHOTOS */}
      <section id="restaurant" className="bg-white pb-24">
        <div className="wrap grid gap-6 md:grid-cols-2">
          {[
            { img: "/img/pizza-oven.jpg", t: "Wood-fired oven", d: "Our oven runs at 450°C, so a pizza bakes in ninety seconds and the crust leopard-spots.", alt: "Pizza baking in a wood-fired oven" },
            { img: "/img/burger-fries.jpg", t: "Burgers and skin-on fries", d: "Twice-fried chips, cut by hand each morning, next to a burger smashed to order.", alt: "Burger with fries on a wooden board" },
          ].map((b, k) => (
            <article key={b.t} className="reveal group relative aspect-[4/3] overflow-hidden rounded-[26px]" style={{ transitionDelay: `${k * 0.15}s` }}>
              <Photo src={b.img} alt={b.alt} sizes="(min-width: 768px) 50vw, 100vw" className="kenburns" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-7 text-white">
                <h3 className="font-display text-5xl">{b.t}</h3>
                <p className="mt-2 max-w-md text-white/85">{b.d}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* BRUSH STROKES + FLOATING BLOB PHOTOS */}
      <section className="overflow-hidden bg-white pb-24">
        <div className="wrap space-y-20">
          <div className="grid items-center gap-12 md:grid-cols-2">
            <Brush className="reveal mx-auto w-full max-w-[520px] px-10 py-16 text-center md:px-14">
              <p className="font-display text-[clamp(2.2rem,4vw,3.2rem)] text-white">Soft dough, slow proof and fresh toppings on every pizza</p>
              <p className="mt-4 text-white/90">We prove our dough for 48 hours, so it’s light, airy and easy to digest.</p>
            </Brush>
            <div className="reveal relative mx-auto aspect-square w-full max-w-[460px]">
              <div className="absolute inset-0 translate-x-4 translate-y-4 rounded-full border-[10px] border-ember/80 [animation:blob_12s_ease-in-out_infinite]" aria-hidden />
              <div className="blob absolute inset-0">
                <Photo src="/img/pizza-slices.jpg" alt="Slices of pepperoni and pepper pizza" sizes="(min-width: 768px) 40vw, 90vw" />
              </div>
            </div>
          </div>
          <div className="grid items-center gap-12 md:grid-cols-2">
            <div className="reveal relative order-2 mx-auto aspect-square w-full max-w-[460px] md:order-1">
              <div className="absolute inset-0 -translate-x-4 translate-y-4 rounded-full border-[10px] border-ember/80 [animation:blob_14s_ease-in-out_infinite]" aria-hidden />
              <div className="blob absolute inset-0" style={{ animationDelay: "-4s" }}>
                <Photo src="/img/room.jpg" alt="The dining room at the restaurant" sizes="(min-width: 768px) 40vw, 90vw" />
              </div>
            </div>
            <Brush tone="peach" className="reveal order-1 mx-auto w-full max-w-[520px] px-10 py-16 text-center md:order-2 md:px-14">
              <p className="font-display text-[clamp(2.2rem,4vw,3.2rem)] text-ink">Order in one click, for delivery or collection</p>
              <p className="mt-4 text-ink/75">Pay by card, Apple Pay or Google Pay and follow your order live from the grill to your door.</p>
              <Link href="/menu" className="btn btn-primary mt-7">Start your order</Link>
            </Brush>
          </div>
        </div>
      </section>

      {/* ENDLESS DISH STRIP */}
      <section className="bg-paper py-20">
        <div className="wrap">
          <Heading main="Customer" accent="favourites" />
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
                  <span className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
                  <span className="absolute inset-x-0 bottom-0 p-5 text-white">
                    <span className="font-display block text-3xl">{m.name}</span>
                    <span className="text-sm font-semibold text-gold">{gbp(m.price)}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* WHY US: three short facts */}
      <section className="bg-white py-20">
        <div className="wrap grid gap-10 text-center md:grid-cols-3">
          {[
            { I: Flame, t: "Cooked over oak", d: "Real wood fire for the pizzas and the grill." },
            { I: Leaf, t: "Halal and vegan options", d: "Every dish marked clearly, with all 14 allergens listed." },
            { I: Clock3, t: `Ready in ${s.prepMinutes} minutes`, d: `Or delivered in about ${s.deliveryMinutes} across central Manchester.` },
          ].map(({ I, t, d }) => (
            <div key={t} className="reveal">
              <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-ember/10 text-ember"><I className="h-7 w-7" /></span>
              <h3 className="font-display mt-4 text-3xl">{t}</h3>
              <p className="mt-1 text-muted">{d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* DELIVERY */}
      <section id="delivery" className="relative overflow-hidden bg-ember py-24 text-white">
        <div aria-hidden className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-white/10" />
        <div aria-hidden className="pointer-events-none absolute -bottom-32 left-1/3 h-80 w-80 rounded-full bg-black/5" />
        <div className="wrap relative grid items-center gap-12 lg:grid-cols-2">
          <div>
            <h2 className="font-display text-[clamp(2.8rem,5.5vw,4.4rem)]">Delivered across central Manchester</h2>
            <p className="mt-3 max-w-lg text-white/90">Our own riders cover the city centre and the inner ring. Enter your postcode to see the fee and minimum order.</p>
            <PostcodeCheck />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {s.zones.map((z) => (
              <div key={z.id} className="rounded-[22px] bg-white p-6 text-ink">
                <Bike className="h-7 w-7 text-ember" />
                <h3 className="font-display mt-3 text-3xl">{z.name}</h3>
                <p className="text-sm text-muted">{z.outwardCodes.join(", ")}</p>
                <dl className="mt-4 space-y-1 text-sm">
                  <div className="flex justify-between"><dt>Delivery</dt><dd className="font-bold">{gbp(z.fee)}</dd></div>
                  <div className="flex justify-between"><dt>Minimum</dt><dd className="font-bold">{gbp(z.minOrder)}</dd></div>
                  {z.freeOver && <div className="flex justify-between"><dt>Free over</dt><dd className="font-bold">{gbp(z.freeOver)}</dd></div>}
                </dl>
              </div>
            ))}
            <div className="flex items-center gap-4 rounded-[22px] bg-ink p-6 sm:col-span-2">
              <Store className="h-8 w-8 shrink-0 text-gold" />
              <p><span className="font-display block text-3xl">Click and collect</span><span className="text-white/75">Ready in about {s.prepMinutes} minutes in the {s.area.split(",")[0]}.</span></p>
            </div>
          </div>
        </div>
      </section>

      {/* ALLERGENS */}
      <section className="doodles py-24">
        <div className="wrap text-center">
          <Heading main="Every allergen," accent="before you pay" />
          <p className="mx-auto mt-4 max-w-xl text-muted">Each dish lists the 14 allergens UK law asks for. Tell us about an allergy at checkout and we’ll call you before we cook.</p>
          <ul className="mx-auto mt-10 flex max-w-4xl flex-wrap justify-center gap-2.5">
            {ALLERGENS.map((a) => (
              <li key={a} className="rounded-full border-2 border-ember/30 bg-white px-4 py-2 text-sm font-semibold">{a}</li>
            ))}
          </ul>
          <Link href="/allergens" className="btn btn-primary mt-10">Allergen guide <ArrowRight className="h-4 w-4" /></Link>
        </div>
      </section>
    </>
  );
}
