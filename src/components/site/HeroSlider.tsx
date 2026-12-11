"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import Photo from "./Photo";
import { Basil, Chili, Garlic, Lemon, Mushroom, Olive, Tomato } from "./Garnish";

type Piece = { C: React.ComponentType<{ className?: string }>; pos: string; size: string; fx: string; fy: string; fr: string; delay: number };

const SLIDES: {
  kicker: string;
  title: [string, string];
  text: string;
  image: string;
  alt: string;
  href: string;
  pieces: Piece[];
}[] = [
  {
    kicker: "Stone-baked at 450°C",
    title: ["Our", "Pizzas"],
    text: "48-hour dough, San Marzano tomato and fior di latte, out of the oven in 90 seconds.",
    image: "/img/pizza-margherita.jpg",
    alt: "Margherita pizza seen from above",
    href: "/menu#pizza",
    pieces: [
      { C: Tomato, pos: "left-[4%] top-[10%]", size: "w-20 lg:w-24", fx: "-260px", fy: "-160px", fr: "-120deg", delay: 0.5 },
      { C: Basil, pos: "left-[16%] top-[2%]", size: "w-20 lg:w-24", fx: "-120px", fy: "-240px", fr: "90deg", delay: 0.65 },
      { C: Chili, pos: "left-[-2%] top-[46%]", size: "w-10 lg:w-12", fx: "-300px", fy: "0px", fr: "-200deg", delay: 0.8 },
      { C: Garlic, pos: "left-[6%] bottom-[4%]", size: "w-14 lg:w-16", fx: "-220px", fy: "220px", fr: "140deg", delay: 0.95 },
      { C: Mushroom, pos: "right-[6%] top-[6%]", size: "w-14 lg:w-16", fx: "240px", fy: "-200px", fr: "160deg", delay: 0.7 },
      { C: Olive, pos: "right-[3%] bottom-[18%]", size: "w-8 lg:w-10", fx: "260px", fy: "120px", fr: "-90deg", delay: 1.05 },
    ],
  },
  {
    kicker: "Smashed to order",
    title: ["Our", "Burgers"],
    text: "Halal beef minced every morning, pressed on the plancha and stacked in a toasted brioche bun.",
    image: "/img/burger-fire.jpg",
    alt: "Cheeseburger with lettuce and tomato",
    href: "/menu#burgers",
    pieces: [
      { C: Tomato, pos: "left-[3%] top-[8%]", size: "w-20 lg:w-24", fx: "-240px", fy: "-200px", fr: "-140deg", delay: 0.5 },
      { C: Chili, pos: "right-[4%] top-[4%]", size: "w-10 lg:w-12", fx: "220px", fy: "-260px", fr: "200deg", delay: 0.65 },
      { C: Basil, pos: "left-[0%] bottom-[10%]", size: "w-20 lg:w-24", fx: "-260px", fy: "200px", fr: "-80deg", delay: 0.8 },
      { C: Garlic, pos: "right-[2%] bottom-[8%]", size: "w-14 lg:w-16", fx: "260px", fy: "200px", fr: "120deg", delay: 0.95 },
    ],
  },
  {
    kicker: "Fresh every lunchtime",
    title: ["Our", "Bowls"],
    text: "Charred chicken, grains and roast veg with crunchy seeds and a tahini dressing.",
    image: "/img/salad-top.jpg",
    alt: "Salad bowl with avocado, chickpeas and greens seen from above",
    href: "/menu#bowls",
    pieces: [
      { C: Lemon, pos: "left-[4%] top-[6%]", size: "w-16 lg:w-20", fx: "-240px", fy: "-200px", fr: "-160deg", delay: 0.5 },
      { C: Basil, pos: "right-[6%] top-[2%]", size: "w-20 lg:w-24", fx: "200px", fy: "-240px", fr: "120deg", delay: 0.65 },
      { C: Tomato, pos: "right-[0%] bottom-[14%]", size: "w-16 lg:w-20", fx: "260px", fy: "160px", fr: "200deg", delay: 0.8 },
      { C: Olive, pos: "left-[6%] bottom-[8%]", size: "w-8 lg:w-10", fx: "-240px", fy: "220px", fr: "-60deg", delay: 0.95 },
      { C: Chili, pos: "left-[-2%] top-[44%]", size: "w-10 lg:w-12", fx: "-300px", fy: "0px", fr: "-200deg", delay: 1.1 },
    ],
  },
];

const DURATION = 7000;

export default function HeroSlider() {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hover, setHover] = useState(false);
  const s = SLIDES[i];
  const go = (d: number) => setI((x) => (x + d + SLIDES.length) % SLIDES.length);

  useEffect(() => {
    if (paused || hover) return;
    const t = setTimeout(() => setI((x) => (x + 1) % SLIDES.length), DURATION);
    return () => clearTimeout(t);
  }, [i, paused, hover]);

  const letters = (word: string, offset: number) =>
    word.split("").map((ch, k) => (
      <span key={k} className="letter grad-text" style={{ animationDelay: `${0.15 + (offset + k) * 0.06}s` }}>
        {ch}
      </span>
    ));

  return (
    <section
      className="relative overflow-hidden"
      aria-roledescription="carousel"
      aria-label="Our dishes"
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
    >
      <div className="grid min-h-[calc(100svh-106px)] lg:grid-cols-2">
        {/* left: words on the doodle paper */}
        <div className="doodles relative flex items-center">
          <div key={i} className="w-full px-[clamp(1.25rem,5vw,5rem)] py-14 text-center lg:text-left" aria-live="polite">
            <p className="font-script enter text-3xl text-ink lg:text-4xl">{s.kicker}</p>
            <h1 className="font-display mt-2 text-[clamp(4rem,8.4vw,8.4rem)] leading-[0.85]">
              <span className="[filter:drop-shadow(0_6px_14px_rgba(238,125,18,0.35))]">
                <span className="inline-block whitespace-nowrap">{letters(s.title[0], 0)}</span>
                <span className="inline-block w-[0.25em]" />
                <span className="inline-block whitespace-nowrap">{letters(s.title[1], s.title[0].length)}</span>
              </span>
            </h1>
            <p className="enter enter-3 mx-auto mt-5 max-w-md text-[17px] leading-relaxed text-muted lg:mx-0">{s.text}</p>
            <div className="enter enter-4 mt-8 flex flex-wrap justify-center gap-3 lg:justify-start">
              <Link href={s.href} className="btn btn-primary">Order now</Link>
              <Link href="/menu" className="btn btn-ghost text-ink">See the menu</Link>
            </div>
          </div>
        </div>

        {/* right: the dish on dark slate, garnish flying in */}
        <div className="relative min-h-[420px] overflow-hidden bg-[#1f1d1c] lg:min-h-0">
          <div
            aria-hidden
            className="absolute inset-0 opacity-70"
            style={{
              backgroundImage:
                "radial-gradient(circle at 30% 20%, rgba(255,255,255,0.07), transparent 40%), radial-gradient(circle at 80% 80%, rgba(255,255,255,0.05), transparent 45%), url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence baseFrequency='.9' numOctaves='3'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23n)' opacity='.18'/%3E%3C/svg%3E\")",
            }}
          />
          <div key={i} className="absolute inset-0 grid place-items-center">
            <div className="relative aspect-square w-[min(78%,560px)]">
              <div className="dish-in absolute inset-[8%]">
                <div className="spin-slow relative h-full w-full overflow-hidden rounded-full shadow-[0_40px_80px_-20px_rgba(0,0,0,0.8)] ring-8 ring-white/5">
                  <Photo src={s.image} alt={s.alt} sizes="(min-width: 1024px) 40vw, 80vw" priority={i === 0} className="scale-[1.25]" />
                </div>
              </div>
              {s.pieces.map(({ C, pos, size, fx, fy, fr, delay }, k) => (
                <div
                  key={k}
                  className={`fly-in absolute ${pos} ${size}`}
                  style={{ animationDelay: `${delay}s`, ["--fx" as string]: fx, ["--fy" as string]: fy, ["--fr" as string]: fr }}
                >
                  <div className="bob drop-shadow-[0_14px_14px_rgba(0,0,0,0.5)]" style={{ animationDelay: `${k * 0.6}s` }}>
                    <C className="h-auto w-full" />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* controls */}
          <div className="absolute bottom-5 left-1/2 flex -translate-x-1/2 items-center gap-2">
            <button onClick={() => go(-1)} aria-label="Previous dish" className="grid h-11 w-11 place-items-center rounded-full text-white/80 transition hover:bg-white/10 hover:text-white">
              <ChevronLeft className="h-5 w-5" />
            </button>
            {SLIDES.map((sl, k) => (
              <button key={k} onClick={() => setI(k)} aria-label={`Show ${sl.title[1]}`} aria-current={k === i} className="grid h-11 w-9 place-items-center">
                <span className={`h-1.5 rounded-full transition-all ${k === i ? "w-9 bg-ember" : "w-5 bg-white/40"}`} />
              </button>
            ))}
            <button onClick={() => go(1)} aria-label="Next dish" className="grid h-11 w-11 place-items-center rounded-full text-white/80 transition hover:bg-white/10 hover:text-white">
              <ChevronRight className="h-5 w-5" />
            </button>
            <button onClick={() => setPaused((p) => !p)} aria-label={paused ? "Play slideshow" : "Pause slideshow"} className="grid h-11 w-11 place-items-center rounded-full text-white/80 transition hover:bg-white/10 hover:text-white">
              {paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
