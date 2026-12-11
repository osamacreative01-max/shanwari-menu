"use client";

import { Check } from "lucide-react";
import { useStore } from "@/lib/store";
import { ALLERGENS } from "@/lib/types";

export default function AllergensPage() {
  const menu = useStore((s) => s.menu);
  return (
    <section className="wrap py-16">
      <h1 className="font-display text-[clamp(2.6rem,6vw,4.6rem)] font-semibold leading-none">Tableau des allergènes</h1>
      <p className="mt-5 max-w-2xl text-lg text-muted">
        Ce tableau indique les 14 allergènes majeurs présents dans chaque plat (règlement européen INCO). Notre cuisine les manipule tous, nous ne pouvons donc pas exclure les traces. En cas d’allergie, signalez-la à la commande et nous vous appellerons avant de cuisiner.
      </p>
      <div className="mt-10 overflow-x-auto rounded-3xl border border-line bg-paper">
        <table className="w-full min-w-[1000px] text-sm">
          <caption className="sr-only">Allergènes de chaque plat</caption>
          <thead>
            <tr className="border-b border-line">
              <th scope="col" className="sticky left-0 bg-paper p-4 text-left">Plat</th>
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
                      <span className="inline-grid h-7 w-7 place-items-center rounded-full bg-ember text-white"><Check className="h-4 w-4" /><span className="sr-only">Contient : {a}</span></span>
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
