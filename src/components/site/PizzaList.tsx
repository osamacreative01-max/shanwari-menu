"use client";

import Image from "next/image";
import { Plus } from "lucide-react";
import { useStore } from "@/lib/store";
import { money } from "@/lib/utils";
import type { MenuItem } from "@/lib/types";
import { Badges, useDialog } from "./ItemDialog";

/** Sizes and their prices, read from a pizza's "Taille" option. */
function sizes(item?: MenuItem) {
  const g = item?.options.find((o) => o.label === "Taille");
  return g ? g.choices.map((c) => ({ label: c.label, price: item!.price + c.price })) : [];
}

/** Pizzas as a compact list, like the paper menu: name, toppings, add button. */
export default function PizzaList({ items, showSizes }: { items: MenuItem[]; showSizes?: boolean }) {
  const open = useDialog((s) => s.open);
  const dealsOn = useStore((s) => s.settings.pizzaDeals);
  const list = sizes(items[0]);

  return (
    <div>
      {showSizes && list.length > 0 && (
        <div className="mb-8 grid items-center gap-6 overflow-hidden rounded-3xl bg-ink p-6 text-white md:grid-cols-[180px_1fr] md:p-8">
          <div className="relative mx-auto aspect-square w-40 md:w-full">
            <Image src="/img/watan/pizza.png" alt="" fill sizes="180px" className="spin-slow object-contain drop-shadow-[0_20px_25px_rgba(0,0,0,0.5)]" />
          </div>
          <div>
            <div className="flex flex-wrap gap-3">
              {list.map((s) => (
                <div key={s.label} className="rounded-2xl bg-white/10 px-5 py-3 text-center">
                  <p className="text-xs font-bold uppercase tracking-wider text-white/70">{s.label}</p>
                  <p className="font-display text-3xl">{money(s.price)}</p>
                </div>
              ))}
            </div>
            {dealsOn && (
              <ul className="mt-4 space-y-1 text-sm font-semibold">
                <li><span className="text-gold">À emporter :</span> 1 pizza achetée = 1 offerte</li>
                <li><span className="text-gold">En livraison :</span> 1 pizza achetée = la 2ème à −50 % · 2 achetées = la 3ème offerte</li>
              </ul>
            )}
          </div>
        </div>
      )}

      <ul className="grid gap-x-8 gap-y-1 rounded-3xl border border-line bg-white p-3 md:grid-cols-2 md:p-5">
        {items.map((m) => (
          <li key={m.id}>
            <button
              onClick={() => open(m.id)}
              disabled={!m.available}
              className="group flex w-full items-center gap-4 rounded-2xl p-3 text-left transition hover:bg-paper disabled:opacity-50"
              aria-label={`${m.name}, dès ${money(m.price)}${m.available ? "" : ", épuisé"}`}
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-display text-2xl leading-none">{m.name}</h3>
                  {m.dietary.length > 0 && <Badges item={m} />}
                  {!m.available && <span className="rounded-full bg-ink px-2 py-0.5 text-[11px] font-bold text-white">Épuisé</span>}
                </div>
                <p className="mt-1 text-sm leading-snug text-muted">{m.description}</p>
              </div>
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-ember text-white transition group-hover:scale-110">
                <Plus className="h-5 w-5" />
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
