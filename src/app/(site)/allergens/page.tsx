"use client";

import { Check } from "lucide-react";
import { useStore } from "@/lib/store";
import { ALLERGENS } from "@/lib/types";

export default function AllergensPage() {
  const menu = useStore((s) => s.menu);
  return (
    <section className="wrap py-16">
      <h1 className="font-display text-[clamp(2.6rem,6vw,4.6rem)] font-semibold leading-none">Allergens and dietary guide</h1>
      <p className="mt-5 max-w-2xl text-lg text-muted">
        This table lists the 14 major allergens in each dish, as required by UK food law. Our kitchen handles all of them, so we can’t rule out traces. If you have an allergy, tell us at checkout and we’ll call you before we cook.
      </p>
      <div className="mt-10 overflow-x-auto rounded-3xl border border-line bg-paper">
        <table className="w-full min-w-[1000px] text-sm">
          <caption className="sr-only">Allergens in each dish</caption>
          <thead>
            <tr className="border-b border-line">
              <th scope="col" className="sticky left-0 bg-paper p-4 text-left">Dish</th>
              {ALLERGENS.map((a) => (
                <th key={a} scope="col" className="p-2 text-center text-xs font-bold [writing-mode:vertical-rl] rotate-180">{a}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {menu.map((m) => (
              <tr key={m.id} className="border-b border-line last:border-0">
                <th scope="row" className="sticky left-0 bg-paper p-4 text-left font-semibold">{m.name}</th>
                {ALLERGENS.map((a) => (
                  <td key={a} className="p-2 text-center">
                    {m.allergens.includes(a) ? (
                      <span className="inline-grid h-7 w-7 place-items-center rounded-full bg-ember text-white"><Check className="h-4 w-4" /><span className="sr-only">Contains {a}</span></span>
                    ) : (
                      <span className="text-line" aria-hidden>·</span>
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
