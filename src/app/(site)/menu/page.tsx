"use client";

import { useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import DishCard from "@/components/site/DishCard";
import { OrderTypeToggle } from "@/components/site/CartDrawer";
import { ALLERGENS, DIETARY, type Allergen, type Dietary } from "@/lib/types";
import { cx } from "@/lib/utils";
import Photo from "@/components/site/Photo";
import PizzaList from "@/components/site/PizzaList";

export default function MenuPage() {
  const categories = useStore((s) => s.categories);
  const menu = useStore((s) => s.menu);
  const [diet, setDiet] = useState<Dietary[]>([]);
  const [avoid, setAvoid] = useState<Allergen[]>([]);
  const [showAvoid, setShowAvoid] = useState(false);

  const visible = useMemo(
    () =>
      menu.filter(
        (m) => diet.every((d) => m.dietary.includes(d)) && avoid.every((a) => !m.allergens.includes(a)),
      ),
    [menu, diet, avoid],
  );
  const cats = [...categories].sort((a, b) => a.sort - b.sort).filter((c) => visible.some((m) => m.categoryId === c.id));

  const toggle = <T,>(arr: T[], v: T) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);

  return (
    <>
      <section className="relative overflow-hidden bg-ink py-20 text-white">
        <div className="absolute inset-0 opacity-45">
          <Photo src="/img/pizza-oven.jpg" alt="" sizes="100vw" className="kenburns" priority />
        </div>
        <div className="absolute inset-0 bg-gradient-to-r from-black/80 to-black/20" />
        <div className="wrap relative grid gap-8 lg:grid-cols-[1fr_380px] lg:items-end">
          <div>
            <p className="font-script enter text-3xl text-gold">Commande en ligne</p>
            <h1 className="font-display enter enter-2 text-[clamp(3.6rem,8vw,7rem)]">Notre carte</h1>
            <p className="enter enter-3 mt-3 max-w-xl text-lg text-white/80">Pizzas, burgers, tacos, sandwichs et tex mex. Prix TTC, allergènes indiqués pour chaque plat.</p>
          </div>
          <div className="enter enter-4 rounded-full bg-white p-1 text-ink"><OrderTypeToggle /></div>
        </div>
      </section>

      <div className="sticky top-[106px] z-30 border-b border-line bg-white/95 backdrop-blur">
        <div className="wrap no-scrollbar flex gap-2 overflow-x-auto py-3">
          {cats.map((c) => (
            <a key={c.id} href={`#${c.id}`} className="flex min-h-11 shrink-0 items-center rounded-full bg-white px-4 text-sm font-bold transition hover:bg-ink hover:text-white">
              {c.name}
            </a>
          ))}
          <span className="mx-1 w-px shrink-0 bg-line" />
          {DIETARY.map((d) => (
            <button
              key={d}
              onClick={() => setDiet((x) => toggle(x, d))}
              aria-pressed={diet.includes(d)}
              className={cx("min-h-11 shrink-0 rounded-full border px-4 text-sm font-semibold transition", diet.includes(d) ? "border-leaf bg-leaf text-white" : "border-line hover:border-ink/40")}
            >
              {d}
            </button>
          ))}
          <button
            onClick={() => setShowAvoid((v) => !v)}
            aria-expanded={showAvoid}
            className={cx("min-h-11 shrink-0 rounded-full border px-4 text-sm font-semibold", avoid.length ? "border-ember bg-ember text-white" : "border-line")}
          >
            Éviter un allergène{avoid.length ? ` (${avoid.length})` : ""}
          </button>
        </div>
        {showAvoid && (
          <div className="wrap flex flex-wrap gap-2 pb-4">
            {ALLERGENS.map((a) => (
              <button
                key={a}
                onClick={() => setAvoid((x) => toggle(x, a))}
                aria-pressed={avoid.includes(a)}
                className={cx("min-h-10 rounded-full border px-3 text-sm", avoid.includes(a) ? "border-ember bg-ember/10 font-bold text-ember-dark" : "border-line bg-white")}
              >
                Sans {a.toLowerCase()}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="doodles"><div className="wrap py-14">
        {cats.length === 0 && <p className="py-20 text-center text-lg text-muted">Aucun plat ne correspond à ces filtres. Retirez-en un.</p>}
        {cats.map((c) => (
          <section key={c.id} id={c.id} className="mb-16 scroll-mt-[190px]">
            <h2 className="font-display mb-7 text-6xl">{c.name}</h2>
            {c.id.startsWith("pizza") ? (
              <PizzaList items={visible.filter((m) => m.categoryId === c.id)} showSizes={c.id === cats.find((x) => x.id.startsWith("pizza"))?.id} />
            ) : (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {visible
                  .filter((m) => m.categoryId === c.id)
                  .map((m) => (
                    <DishCard key={m.id} item={m} />
                  ))}
              </div>
            )}
          </section>
        ))}
      </div></div>
    </>
  );
}
