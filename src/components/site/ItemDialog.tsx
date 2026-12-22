"use client";

import { useEffect, useMemo, useState } from "react";
import { create } from "zustand";
import { X, Minus, Plus, AlertTriangle } from "lucide-react";
import { useStore } from "@/lib/store";
import { money } from "@/lib/utils";
import Photo from "./Photo";
import type { MenuItem } from "@/lib/types";
import Rolling from "@/components/site/Rolling";

export const useDialog = create<{ itemId: string | null; open: (id: string) => void; close: () => void }>((set) => ({
  itemId: null,
  open: (id) => set({ itemId: id }),
  close: () => set({ itemId: null }),
}));

export function Badges({ item, dark = false }: { item: MenuItem; dark?: boolean }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {item.dietary.map((d) => (
        <span
          key={d}
          className={`rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide ${
            d === "Épicé" ? "bg-ember/15 text-ember-dark" : d === "Halal" ? (dark ? "bg-white/10 text-white" : "bg-ink/[0.07] text-ink") : "bg-leaf/15 text-leaf"
          }`}
        >
          {d}
        </span>
      ))}
    </div>
  );
}

function Body({ item }: { item: MenuItem }) {
  const close = useDialog((s) => s.close);
  const addToCart = useStore((s) => s.addToCart);
  const setCartOpen = useStore((s) => s.setCartOpen);
  const [qty, setQty] = useState(1);
  const [note, setNote] = useState("");
  const [picked, setPicked] = useState<Record<string, string[]>>(() =>
    Object.fromEntries(item.options.map((g) => [g.id, g.required && !g.multi ? [g.choices[0].id] : []])),
  );

  const unit = useMemo(
    () =>
      item.price +
      item.options.reduce(
        (s, g) => s + g.choices.filter((c) => picked[g.id]?.includes(c.id)).reduce((a, c) => a + c.price, 0),
        0,
      ),
    [item, picked],
  );

  const toggle = (gid: string, cid: string, multi: boolean) =>
    setPicked((p) => {
      const cur = p[gid] ?? [];
      if (!multi) return { ...p, [gid]: [cid] };
      return { ...p, [gid]: cur.includes(cid) ? cur.filter((x) => x !== cid) : [...cur, cid] };
    });

  const missing = item.options.find((g) => g.required && !(picked[g.id]?.length));

  const add = () => {
    if (missing) return;
    addToCart({
      itemId: item.id,
      name: item.name,
      unitPrice: unit,
      qty,
      vatRate: item.vatRate,
      group: item.categoryId,
      note: note.trim() || undefined,
      choices: item.options.flatMap((g) =>
        g.choices.filter((c) => picked[g.id]?.includes(c.id)).map((c) => ({ group: g.label, label: c.label })),
      ),
    });
    close();
    setCartOpen(true);
  };

  return (
    <div className="grid max-h-[92vh] grid-cols-[minmax(0,1fr)] overflow-y-auto md:grid-cols-2 md:overflow-hidden">
      <div className={`relative overflow-hidden bg-paper md:h-full md:min-h-[560px] ${item.image ? "h-[280px]" : "h-[180px]"}`}>
        <Photo src={item.image} alt={item.name} category={item.categoryId} sizes="(min-width: 768px) 50vw, 100vw" className="kenburns" priority />
      </div>
      <div className="flex flex-col md:max-h-[92vh] md:overflow-y-auto">
        <div className="flex-1 p-6 md:p-8">
          <Badges item={item} />
          <h2 id="dish-title" className="font-display mt-3 text-5xl">
            {item.name}
          </h2>
          <p className="mt-3 leading-relaxed text-muted">{item.description}</p>
          {!!item.calories && (
            <p className="mt-3 text-sm text-muted">{item.calories} kcal · Un adulte a besoin d’environ 2000 kcal par jour</p>
          )}

          <div className="mt-5 rounded-2xl border border-gold/50 bg-gold/10 p-4">
            <p className="flex items-center gap-2 text-sm font-bold">
              <AlertTriangle className="h-4 w-4 text-ember-dark" /> Allergènes
            </p>
            <p className="mt-1 text-sm">
              {item.allergens.length ? item.allergens.join(", ") : "Aucun des 14 allergènes majeurs"}
            </p>
            <p className="mt-1 text-xs text-muted">Préparé dans une cuisine qui manipule les 14 allergènes. Signalez vos allergies à la commande.</p>
          </div>

          {item.options.map((g) => (
            <fieldset key={g.id} className="mt-6">
              <legend className="mb-2 flex w-full items-center justify-between text-sm font-bold">
                {g.label}
                <span className="text-xs font-semibold text-muted">{g.required ? "Obligatoire" : "Facultatif"}</span>
              </legend>
              <div className="grid gap-2">
                {g.choices.map((c) => {
                  const on = picked[g.id]?.includes(c.id);
                  return (
                    <label
                      key={c.id}
                      className={`flex min-h-12 cursor-pointer items-center justify-between rounded-xl border-[1.5px] px-4 transition ${
                        on ? "border-ember bg-ember/5" : "border-line hover:border-ink/30"
                      }`}
                    >
                      <span className="flex items-center gap-3">
                        <input
                          type={g.multi ? "checkbox" : "radio"}
                          name={g.id}
                          checked={!!on}
                          onChange={() => toggle(g.id, c.id, g.multi)}
                          className="h-4 w-4 accent-[var(--ember)]"
                        />
                        {c.label}
                      </span>
                      <span className="text-sm text-muted">{c.price ? `+${money(c.price)}` : ""}</span>
                    </label>
                  );
                })}
              </div>
            </fieldset>
          ))}

          <label className="label mt-6" htmlFor="note">
            Note pour la cuisine
          </label>
          <input id="note" className="field" placeholder="Sans oignons, sauce à part…" value={note} onChange={(e) => setNote(e.target.value)} maxLength={120} />
        </div>

        <div className="sticky bottom-0 flex items-center gap-3 border-t border-line bg-paper p-4 md:p-6">
          <div className="flex items-center rounded-full border border-line">
            <button className="grid h-11 w-11 place-items-center" onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="Un de moins">
              <Minus className="h-4 w-4" />
            </button>
            <span className="w-6 text-center font-bold tabular-nums" aria-live="polite">{qty}</span>
            <button className="grid h-11 w-11 place-items-center" onClick={() => setQty((q) => q + 1)} aria-label="Un de plus">
              <Plus className="h-4 w-4" />
            </button>
          </div>
          <button className="btn btn-primary min-w-0 flex-1 !px-4" disabled={!item.available || !!missing} onClick={add}>
            {missing ? <span className="truncate">Choisissez : {missing.label}</span> : item.available ? <span className="truncate">Ajouter<span className="hidden sm:inline"> au panier</span> · <Rolling cents={unit * qty} /></span> : "Épuisé aujourd’hui"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function ItemDialog() {
  const itemId = useDialog((s) => s.itemId);
  const close = useDialog((s) => s.close);
  const item = useStore((s) => s.menu.find((m) => m.id === itemId));

  useEffect(() => {
    if (!itemId) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [itemId, close]);

  if (!item) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 md:items-center md:p-6" onClick={close}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="dish-title"
        className="relative w-full max-w-5xl overflow-hidden rounded-t-3xl bg-paper md:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button onClick={close} aria-label="Fermer" className="absolute right-3 top-3 z-10 grid h-11 w-11 place-items-center rounded-full bg-white/90 shadow">
          <X className="h-5 w-5" />
        </button>
        <Body key={item.id} item={item} />
      </div>
    </div>
  );
}
