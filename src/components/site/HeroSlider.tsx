"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, Bike, ChevronLeft, ChevronRight, Pause, Play, ShoppingBag } from "lucide-react";
import Photo from "./Photo";
import { useStore } from "@/lib/store";
import { money } from "@/lib/utils";

// Real ingredient photos (Unsplash licence), cut out of their white background.
const ING = {
  tomato: "/img/ingredients/tomato-slice.png",
  tomato2: "/img/ingredients/tomato-slice-2.png",
  tomatoHalf: "/img/ingredients/tomato-half.png",
  basil: "/img/ingredients/basil.png",
  chili: "/img/ingredients/chili.png",
  lemon: "/img/ingredients/lemon.png",
};

type Piece = { img: string; pos: string; size: string; fx: string; fy: string; fr: string; delay: number };

const SLIDES: {
  kicker: string;
  title: [string, string];
  ghost: string;
  text: string;
  image: string;
  alt: string;
  href: string;
  itemId: string;
  badge: string;
  spin: boolean;
  pieces: Piece[];
}[] = [
  {
    kicker: "Plus de 45 recettes",
    title: ["Nos", "Pizzas"],
    ghost: "Pizza",
    text: "Base tomate, crème fraîche ou nos spéciales, en Junior, Senior ou Mega. À emporter, 1 pizza achetée = 1 offerte.",
    image: "/img/watan/pizza.png",
    alt: "Pizza garnie vue de dessus",
    href: "/menu#pizzas-tomate",
    itemId: "margherita",
    badge: "1 ACHETÉE = 1 OFFERTE • À EMPORTER • ",
    spin: true,
    pieces: [
      { img: ING.tomato, pos: "left-[4%] top-[10%]", size: "w-20 lg:w-24", fx: "-260px", fy: "-160px", fr: "-120deg", delay: 0.5 },
      { img: ING.basil, pos: "left-[16%] top-[2%]", size: "w-20 lg:w-24", fx: "-120px", fy: "-240px", fr: "90deg", delay: 0.65 },
      { img: ING.chili, pos: "left-[-2%] top-[46%]", size: "w-24 lg:w-28", fx: "-300px", fy: "0px", fr: "-200deg", delay: 0.8 },
      { img: ING.tomatoHalf, pos: "left-[6%] bottom-[4%]", size: "w-14 lg:w-16", fx: "-220px", fy: "220px", fr: "140deg", delay: 0.95 },
      { img: ING.tomato2, pos: "right-[22%] bottom-[-2%]", size: "w-14 lg:w-16", fx: "240px", fy: "200px", fr: "160deg", delay: 0.7 },
      { img: ING.basil, pos: "right-[3%] bottom-[18%]", size: "w-12 lg:w-14", fx: "260px", fy: "120px", fr: "-90deg", delay: 1.05 },
    ],
  },
  {
    kicker: "Seul ou en menu",
    title: ["Nos", "Burgers"],
    ghost: "Burger",
    text: "Cheese, double cheese, chicken, fish, veggie ou smash, avec crudités et la sauce de votre choix.",
    image: "/img/watan/burger-cheese.png",
    alt: "Cheese burger avec salade, tomate et cheddar",
    href: "/menu#burgers",
    itemId: "cheese-burger",
    badge: "MENU FRITES + BOISSON • SAUCE AU CHOIX • ",
    spin: false,
    pieces: [
      { img: ING.tomato, pos: "left-[3%] top-[8%]", size: "w-20 lg:w-24", fx: "-240px", fy: "-200px", fr: "-140deg", delay: 0.5 },
      { img: ING.chili, pos: "right-[30%] top-[-4%]", size: "w-24 lg:w-28", fx: "220px", fy: "-260px", fr: "200deg", delay: 0.65 },
      { img: ING.basil, pos: "left-[0%] bottom-[10%]", size: "w-20 lg:w-24", fx: "-260px", fy: "200px", fr: "-80deg", delay: 0.8 },
      { img: ING.tomatoHalf, pos: "right-[2%] bottom-[8%]", size: "w-14 lg:w-16", fx: "260px", fy: "200px", fr: "120deg", delay: 0.95 },
    ],
  },
  {
    kicker: "Jusqu’à 3 viandes",
    title: ["Nos", "Tacos"],
    ghost: "Tacos",
    text: "Garnis de frites et de notre sauce fromagère. Choisis ta taille, tes viandes et tes sauces, gratiné en option.",
    image: "/img/watan/tacos.png",
    alt: "Tacos grillés coupés en deux",
    href: "/menu#tacos",
    itemId: "tacos",
    badge: "FRITES • SAUCE FROMAGÈRE • GRATINÉ • ",
    spin: false,
    pieces: [
      { img: ING.lemon, pos: "left-[4%] top-[6%]", size: "w-16 lg:w-20", fx: "-240px", fy: "-200px", fr: "-160deg", delay: 0.5 },
      { img: ING.chili, pos: "right-[28%] top-[-2%]", size: "w-24 lg:w-28", fx: "200px", fy: "-240px", fr: "120deg", delay: 0.65 },
      { img: ING.tomato, pos: "right-[0%] bottom-[14%]", size: "w-16 lg:w-20", fx: "260px", fy: "160px", fr: "200deg", delay: 0.8 },
      { img: ING.basil, pos: "left-[6%] bottom-[8%]", size: "w-12 lg:w-14", fx: "-240px", fy: "220px", fr: "-60deg", delay: 0.95 },
      { img: ING.basil, pos: "left-[-2%] top-[44%]", size: "w-16 lg:w-20", fx: "-300px", fy: "0px", fr: "-200deg", delay: 1.1 },
    ],
  },
];

const DURATION = 7000;
const pad = (n: number) => String(n).padStart(2, "0");

/** Circular text that turns slowly, with the dish price in the middle. */
function PriceBadge({ text, price }: { text: string; price?: number }) {
  return (
    <div className="pop-in relative h-28 w-28 lg:h-36 lg:w-36" style={{ animationDelay: "0.9s" }}>
      <svg viewBox="0 0 100 100" className="spin-badge absolute inset-0 h-full w-full" aria-hidden>
        <defs>
          <path id="badge-circle" d="M50,50 m-38,0 a38,38 0 1,1 76,0 a38,38 0 1,1 -76,0" />
        </defs>
        <circle cx="50" cy="50" r="49" fill="var(--ember)" />
        <text fill="#fff" fontSize="8.4" fontWeight="700">
          <textPath href="#badge-circle" textLength="236" lengthAdjust="spacingAndGlyphs">{text}</textPath>
        </text>
      </svg>
      <div className="absolute inset-[24%] grid place-items-center rounded-full bg-white text-center shadow-inner">
        <div>
          <p className="text-[9px] font-bold uppercase tracking-wider text-muted lg:text-[10px]">dès</p>
          <p className="font-display text-xl leading-none text-ink lg:text-2xl">{price ? money(price) : "—"}</p>
        </div>
      </div>
    </div>
  );
}

export default function HeroSlider() {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hover, setHover] = useState(false);
  const menu = useStore((st) => st.menu);
  const settings = useStore((st) => st.settings);
  const s = SLIDES[i];
  const price = menu.find((m) => m.id === s.itemId)?.price;
  const running = !paused && !hover;
  const go = (d: number) => setI((x) => (x + d + SLIDES.length) % SLIDES.length);

  useEffect(() => {
    if (!running) return;
    const t = setTimeout(() => setI((x) => (x + 1) % SLIDES.length), DURATION);
    return () => clearTimeout(t);
  }, [i, running]);

  const letters = (word: string, offset: number) =>
    word.split("").map((ch, k) => (
      <span key={k} className="letter grad-text" style={{ animationDelay: `${0.15 + (offset + k) * 0.06}s` }}>
        {ch}
      </span>
    ));

  return (
    <section
      className="relative overflow-hidden bg-white"
      aria-roledescription="carousel"
      aria-label="Nos produits"
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
    >
      <div className="grid min-h-[calc(100svh-106px)] lg:grid-cols-[1fr_1.05fr]">
        {/* left: words on the doodle paper */}
        <div className="doodles relative flex flex-col justify-center">
          <div key={i} className="w-full px-[clamp(1.25rem,5vw,5rem)] pb-10 pt-12 text-center lg:pb-6 lg:text-left" aria-live="polite">
            <div className="enter inline-flex flex-wrap items-center justify-center gap-x-4 gap-y-1 rounded-full border border-line bg-white/90 px-4 py-2 text-[13px] font-semibold text-ink shadow-sm backdrop-blur">
              <span className="inline-flex items-center gap-1.5"><Bike className="h-4 w-4 text-ember" /> Livraison gratuite ~{settings.deliveryMinutes} min</span>
              <span className="hidden h-4 w-px bg-line sm:block" />
              <span className="inline-flex items-center gap-1.5"><ShoppingBag className="h-4 w-4 text-ember" /> À emporter en {settings.prepMinutes} min</span>
            </div>

            <p className="font-script enter enter-2 relative mx-auto mt-6 w-fit text-3xl text-ink lg:mx-0 lg:text-4xl">
              {s.kicker}
              <svg aria-hidden viewBox="0 0 200 12" preserveAspectRatio="none" className="draw-under absolute -bottom-2 left-0 h-3 w-full text-ember" style={{ animationDelay: "0.5s" }}>
                <path d="M2 8 C 50 2, 120 2, 198 7" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" />
              </svg>
            </p>

            <h1 className="font-display mt-4 text-[clamp(4rem,8.4vw,8.6rem)] leading-[0.85]">
              <span className="[filter:drop-shadow(0_6px_14px_rgba(202,14,4,0.35))]">
                <span className="inline-block whitespace-nowrap">{letters(s.title[0], 0)}</span>
                <span className="inline-block w-[0.25em]" />
                <span className="inline-block whitespace-nowrap">{letters(s.title[1], s.title[0].length)}</span>
              </span>
            </h1>

            <p className="enter enter-3 mx-auto mt-5 max-w-md text-[17px] leading-relaxed text-muted lg:mx-0">{s.text}</p>

            <div className="enter enter-4 mt-8 flex flex-wrap items-center justify-center gap-3 lg:justify-start">
              <Link href={s.href} className="btn btn-primary group">
                Commander <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
              </Link>
              <Link href="/menu" className="btn btn-ghost text-ink">Voir toute la carte</Link>
            </div>
          </div>

          {/* slide picker with photos and a timer bar */}
          <div className="hidden w-full gap-3 px-[clamp(1.25rem,5vw,5rem)] pb-10 pt-4 lg:grid lg:grid-cols-3">
            {SLIDES.map((sl, k) => (
              <button
                key={k}
                onClick={() => setI(k)}
                aria-label={`Voir ${sl.title[1]}`}
                aria-current={k === i}
                className={`group relative flex items-center gap-3 overflow-hidden rounded-2xl border bg-white p-2.5 text-left transition ${
                  k === i ? "border-ember shadow-[0_12px_30px_-12px_rgba(202,14,4,0.55)]" : "border-line hover:-translate-y-0.5 hover:border-ember/50"
                }`}
              >
                <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-full">
                  <Photo src={sl.image} alt="" sizes="48px" className={`transition duration-500 ${k === i ? "scale-125" : "group-hover:scale-110"}`} />
                </span>
                <span>
                  <span className="block text-[11px] font-bold text-muted">{pad(k + 1)}</span>
                  <span className="font-display block text-xl leading-none">{sl.title[1]}</span>
                </span>
                {k === i && (
                  <span className="absolute inset-x-0 bottom-0 h-1 bg-ember/15">
                    <span
                      key={`${i}-${running}`}
                      className={`block h-full bg-ember ${running ? "progress" : ""}`}
                      style={{ animationDuration: `${DURATION}ms`, transform: running ? undefined : "scaleX(1)" }}
                    />
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>

        {/* right: the dish on dark slate */}
        <div className="relative min-h-[460px] overflow-hidden bg-[#1f1d1c] lg:min-h-0 lg:rounded-bl-[120px]">
          <div
            aria-hidden
            className="absolute inset-0 opacity-70"
            style={{
              backgroundImage:
                "radial-gradient(circle at 30% 20%, rgba(255,255,255,0.07), transparent 40%), radial-gradient(circle at 80% 80%, rgba(255,255,255,0.05), transparent 45%), url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence baseFrequency='.9' numOctaves='3'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23n)' opacity='.18'/%3E%3C/svg%3E\")",
            }}
          />

          {/* big outlined word behind the dish */}
          <p
            key={`ghost-${i}`}
            aria-hidden
            className="ghost-word font-display opacity-100 pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 select-none whitespace-nowrap text-center text-[clamp(7rem,17vw,17rem)] leading-none"
          >
            {s.ghost}
          </p>

          <div key={i} className="absolute inset-0 grid place-items-center">
            <div className="relative aspect-square w-[min(80%,580px)]">
              {/* warm glow and a dotted ring turning the other way */}
              <div aria-hidden className="glow absolute inset-[4%] rounded-full bg-[radial-gradient(circle,rgba(202,14,4,0.55),rgba(202,14,4,0)_68%)] blur-2xl" />
              <div aria-hidden className="spin-rev absolute inset-[2%] rounded-full border-2 border-dashed border-white/15" />

              <div className="dish-in absolute inset-[9%]">
                <div aria-hidden className="absolute inset-[4%] rounded-full bg-[radial-gradient(circle_at_50%_40%,#3a3633,#191716_70%)] shadow-[0_40px_80px_-20px_rgba(0,0,0,0.85)] ring-[10px] ring-white/[0.06]" />
                <div className={`relative h-full w-full ${s.spin ? "spin-slow" : "bob"}`}>
                  <Image src={s.image} alt={s.alt} fill sizes="(min-width: 1024px) 42vw, 80vw" priority={i === 0} className={`object-contain drop-shadow-[0_30px_30px_rgba(0,0,0,0.6)] ${s.spin ? "" : "scale-[0.86]"}`} />
                </div>
              </div>

              {s.pieces.map(({ img, pos, size, fx, fy, fr, delay }, k) => (
                <div
                  key={k}
                  className={`fly-in absolute ${pos} ${size}`}
                  style={{ animationDelay: `${delay}s`, ["--fx" as string]: fx, ["--fy" as string]: fy, ["--fr" as string]: fr }}
                >
                  <div className="bob drop-shadow-[0_14px_14px_rgba(0,0,0,0.5)]" style={{ animationDelay: `${k * 0.6}s` }}>
                    <Image src={img} alt="" width={240} height={240} sizes="140px" className="h-auto w-full" />
                  </div>
                </div>
              ))}

              <Link href={s.href} aria-label={`Commander ${s.title[1]}`} className="absolute right-[-2%] top-[-2%] transition hover:scale-105">
                <PriceBadge text={s.badge} price={price} />
              </Link>
            </div>
          </div>

          {/* controls */}
          <div className="absolute bottom-5 left-1/2 flex -translate-x-1/2 items-center gap-1 rounded-full bg-black/30 px-2 backdrop-blur">
            <button onClick={() => go(-1)} aria-label="Précédent" className="grid h-11 w-11 place-items-center rounded-full text-white/80 transition hover:bg-white/10 hover:text-white">
              <ChevronLeft className="h-5 w-5" />
            </button>
            <p className="font-display min-w-16 text-center text-lg tracking-wider text-white" aria-hidden>
              <span className="text-ember">{pad(i + 1)}</span> / {pad(SLIDES.length)}
            </p>
            <button onClick={() => go(1)} aria-label="Suivant" className="grid h-11 w-11 place-items-center rounded-full text-white/80 transition hover:bg-white/10 hover:text-white">
              <ChevronRight className="h-5 w-5" />
            </button>
            <button onClick={() => setPaused((p) => !p)} aria-label={paused ? "Lancer le diaporama" : "Mettre en pause"} className="grid h-11 w-11 place-items-center rounded-full text-white/80 transition hover:bg-white/10 hover:text-white">
              {paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
