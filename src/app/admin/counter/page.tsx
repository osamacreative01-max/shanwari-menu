"use client";

import { useMemo, useState } from "react";
import { Minus, Plus, Printer, Trash2, X, Check } from "lucide-react";
import { useStore } from "@/lib/store";
import { cartSubtotal, cx, money, pizzaDeal } from "@/lib/utils";
import { printSlip } from "@/lib/print";
import type { CartLine, MenuItem, Order } from "@/lib/types";

type Line = CartLine;

const lineKey = (l: Omit<Line, "key">) => l.itemId + "|" + l.choices.map((c) => c.label).join(",") + "|" + (l.note ?? "");

/** Picks options (size, sauce, extras…) for a dish before it goes on the ticket. */
function Options({ item, onAdd, onClose }: { item: MenuItem; onAdd: (l: Omit<Line, "key">) => void; onClose: () => void }) {
  const [picked, setPicked] = useState<Record<string, string[]>>(() =>
    Object.fromEntries(item.options.map((g) => [g.id, g.required && !g.multi ? [g.choices[0].id] : []])),
  );
  const [note, setNote] = useState("");
  const unit = item.price + item.options.reduce((s, g) => s + g.choices.filter((c) => picked[g.id]?.includes(c.id)).reduce((a, c) => a + c.price, 0), 0);
  const missing = item.options.find((g) => g.required && !picked[g.id]?.length);
  const toggle = (gid: string, cid: string, multi: boolean) =>
    setPicked((p) => ({ ...p, [gid]: !multi ? [cid] : p[gid]?.includes(cid) ? p[gid].filter((x) => x !== cid) : [...(p[gid] ?? []), cid] }));

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={item.name} className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-paper p-6" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-4">
          <h2 className="font-display text-3xl">{item.name}</h2>
          <button onClick={onClose} aria-label="Close" className="grid h-10 w-10 place-items-center rounded-full hover:bg-black/5"><X className="h-5 w-5" /></button>
        </div>
        {item.options.map((g) => (
          <fieldset key={g.id} className="mt-4">
            <legend className="mb-2 text-sm font-bold">{g.label} <span className="font-normal text-muted">{g.required ? "· required" : "· optional"}</span></legend>
            <div className="grid grid-cols-2 gap-2">
              {g.choices.map((c) => {
                const on = picked[g.id]?.includes(c.id);
                return (
                  <button key={c.id} type="button" onClick={() => toggle(g.id, c.id, g.multi)}
                    className={cx("min-h-12 rounded-xl border-[1.5px] px-3 text-left text-sm", on ? "border-ember bg-ember/5 font-bold" : "border-line")}>
                    {c.label} {c.price ? <span className="text-muted">+{money(c.price)}</span> : null}
                  </button>
                );
              })}
            </div>
          </fieldset>
        ))}
        <label className="label mt-4" htmlFor="c-note">Note for the kitchen</label>
        <input id="c-note" className="field" value={note} onChange={(e) => setNote(e.target.value)} maxLength={120} placeholder="No onions, sauce on the side…" />
        <button
          disabled={!!missing}
          className="btn btn-primary mt-5 w-full"
          onClick={() =>
            onAdd({
              itemId: item.id, name: item.name, unitPrice: unit, qty: 1, vatRate: item.vatRate, group: item.categoryId,
              note: note.trim() || undefined,
              choices: item.options.flatMap((g) => g.choices.filter((c) => picked[g.id]?.includes(c.id)).map((c) => ({ group: g.label, label: c.label }))),
            })
          }
        >
          {missing ? `Choose: ${missing.label}` : `Add · ${money(unit)}`}
        </button>
      </div>
    </div>
  );
}

export default function CounterOrder() {
  const categories = useStore((s) => s.categories);
  const menu = useStore((s) => s.menu);
  const settings = useStore((s) => s.settings);
  const [cat, setCat] = useState<string | null>(null);
  const [lines, setLines] = useState<Line[]>([]);
  const [picking, setPicking] = useState<MenuItem | null>(null);
  const [dineIn, setDineIn] = useState(false);
  const [table, setTable] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [allergy, setAllergy] = useState("");
  const [payment, setPayment] = useState<"cash" | "card">("cash");
  const [paid, setPaid] = useState(true);
  const [printKitchen, setPrintKitchen] = useState(true);
  const [printReceipt, setPrintReceipt] = useState(true);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [done, setDone] = useState<Order | null>(null);

  const cats = useMemo(() => [...categories].sort((a, b) => a.sort - b.sort), [categories]);
  const current = cat ?? cats[0]?.id;
  const items = menu.filter((m) => m.categoryId === current);

  const subtotal = cartSubtotal(lines);
  const deal = pizzaDeal(lines, "collection", settings.pizzaDeals && !dineIn);
  const total = subtotal - deal.discount;

  const add = (l: Omit<Line, "key">) => {
    const key = lineKey(l);
    setLines((cur) => (cur.some((x) => x.key === key) ? cur.map((x) => (x.key === key ? { ...x, qty: x.qty + 1 } : x)) : [...cur, { ...l, key }]));
    setPicking(null);
    setDone(null);
  };
  const tap = (item: MenuItem) => {
    if (!item.available) return;
    if (item.options.length) setPicking(item);
    else add({ itemId: item.id, name: item.name, unitPrice: item.price, qty: 1, vatRate: item.vatRate, group: item.categoryId, choices: [] });
  };
  const setQty = (key: string, qty: number) => setLines((cur) => (qty <= 0 ? cur.filter((l) => l.key !== key) : cur.map((l) => (l.key === key ? { ...l, qty } : l))));

  const reset = () => {
    setLines([]); setTable(""); setName(""); setPhone(""); setAllergy(""); setErr("");
  };

  const send = async () => {
    setBusy(true);
    setErr("");
    try {
      const res = await fetch("/api/admin/counter-orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lines, dineIn, table, payment, paid, allergyNote: allergy.trim() || undefined, customer: { name, phone } }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not save the order.");
      const order: Order = data.order;
      if (printKitchen) printSlip(order, "kitchen", settings);
      if (printReceipt) setTimeout(() => printSlip(order, "receipt", settings), printKitchen ? 1500 : 0);
      setDone(order);
      reset();
      useStore.getState().loadOrders().catch(() => {});
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <h1 className="font-display text-4xl font-semibold">Counter order</h1>
      <p className="mt-1 text-muted">For customers in the shop. The order goes straight to the kitchen and the slip prints.</p>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        {/* Menu */}
        <section className="min-w-0">
          <div className="flex flex-wrap gap-2 pb-2" role="tablist" aria-label="Categories">
            {cats.map((c) => (
              <button key={c.id} role="tab" aria-selected={c.id === current} onClick={() => setCat(c.id)}
                className={cx("shrink-0 rounded-full px-4 py-2 text-sm font-bold", c.id === current ? "bg-ink text-white" : "bg-white")}>
                {c.name}
              </button>
            ))}
          </div>
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
            {items.map((m) => (
              <button key={m.id} onClick={() => tap(m)} disabled={!m.available} aria-label={`${m.name}, ${m.available ? money(m.price) : "sold out"}`}
                className={cx("flex min-h-24 flex-col justify-between rounded-2xl bg-white p-3 text-left shadow-sm transition active:scale-[0.97]", m.available ? "hover:ring-2 hover:ring-ember" : "opacity-40")}>
                <span className="text-sm font-bold leading-tight">{m.name}</span>
                <span className="mt-2 text-sm text-muted">{m.available ? money(m.price) : "Sold out"}{m.options.length ? " · options" : ""}</span>
              </button>
            ))}
          </div>
        </section>

        {/* Ticket */}
        <aside className="h-fit rounded-3xl bg-white p-5 shadow-sm lg:sticky lg:top-6">
          <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Order type">
            {([[false, "À emporter"], [true, "Sur place"]] as const).map(([v, label]) => (
              <button key={label} role="radio" aria-checked={dineIn === v} onClick={() => setDineIn(v)}
                className={cx("rounded-xl border-[1.5px] py-2.5 text-sm font-bold", dineIn === v ? "border-ember bg-ember/5 text-ember-dark" : "border-line")}>
                {label}
              </button>
            ))}
          </div>

          {lines.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted">Tap dishes on the left to add them.</p>
          ) : (
            <ul className="mt-4 divide-y divide-line">
              {lines.map((l) => (
                <li key={l.key} className="flex items-center gap-2 py-2.5">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold">{l.name}</p>
                    {(l.choices.length > 0 || l.note) && <p className="truncate text-xs text-muted">{[...l.choices.map((c) => c.label), l.note].filter(Boolean).join(", ")}</p>}
                  </div>
                  <div className="flex items-center rounded-full border border-line">
                    <button className="grid h-8 w-8 place-items-center" onClick={() => setQty(l.key, l.qty - 1)} aria-label={`One less ${l.name}`}>{l.qty === 1 ? <Trash2 className="h-3.5 w-3.5" /> : <Minus className="h-3.5 w-3.5" />}</button>
                    <span className="w-5 text-center text-sm font-bold tabular-nums">{l.qty}</span>
                    <button className="grid h-8 w-8 place-items-center" onClick={() => setQty(l.key, l.qty + 1)} aria-label={`One more ${l.name}`}><Plus className="h-3.5 w-3.5" /></button>
                  </div>
                  <span className="w-16 text-right text-sm tabular-nums">{money(l.unitPrice * l.qty)}</span>
                </li>
              ))}
            </ul>
          )}

          <div className="mt-3 space-y-2">
            <div className="grid grid-cols-2 gap-2">
              {dineIn && <input className="field" placeholder="Table no." aria-label="Table number" value={table} onChange={(e) => setTable(e.target.value)} maxLength={10} />}
              <input className={cx("field", !dineIn && "col-span-2")} placeholder="Name (optional)" aria-label="Customer name" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} />
            </div>
            {!dineIn && <input className="field" placeholder="Phone (optional)" aria-label="Customer phone" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} maxLength={20} />}
            <input className="field" placeholder="Allergy (optional)" aria-label="Allergy" value={allergy} onChange={(e) => setAllergy(e.target.value)} maxLength={300} />
          </div>

          <div className="mt-4 space-y-1 border-t border-line pt-3 text-sm">
            {deal.discount > 0 && <p className="flex justify-between text-leaf"><span>{deal.label}</span><span>−{money(deal.discount)}</span></p>}
            <p className="flex justify-between text-xl font-bold"><span>Total</span><span className="tabular-nums">{money(total)}</span></p>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2" role="radiogroup" aria-label="Payment">
            {([["cash", "Cash"], ["card", "Card terminal"]] as const).map(([v, label]) => (
              <button key={v} role="radio" aria-checked={payment === v} onClick={() => setPayment(v)}
                className={cx("rounded-xl border-[1.5px] py-2 text-sm font-bold", payment === v ? "border-ink bg-ink text-white" : "border-line")}>
                {label}
              </button>
            ))}
          </div>
          <div className="mt-3 space-y-1.5 text-sm">
            <label className="flex items-center gap-2"><input type="checkbox" className="h-4 w-4 accent-[var(--ember)]" checked={paid} onChange={(e) => setPaid(e.target.checked)} /> Paid now</label>
            <label className="flex items-center gap-2"><input type="checkbox" className="h-4 w-4 accent-[var(--ember)]" checked={printKitchen} onChange={(e) => setPrintKitchen(e.target.checked)} /> Print kitchen slip</label>
            <label className="flex items-center gap-2"><input type="checkbox" className="h-4 w-4 accent-[var(--ember)]" checked={printReceipt} onChange={(e) => setPrintReceipt(e.target.checked)} /> Print customer ticket</label>
          </div>

          {err && <p role="alert" className="mt-3 rounded-xl bg-red-50 p-2.5 text-sm text-red-700">{err}</p>}
          <button className="btn btn-primary mt-4 w-full" disabled={!lines.length || busy} onClick={send}>
            {busy ? "Sending…" : `Send to kitchen · ${money(total)}`}
          </button>

          {done && (
            <div className="mt-4 rounded-2xl bg-leaf/10 p-3 text-sm">
              <p className="flex items-center gap-2 font-bold text-leaf"><Check className="h-4 w-4" /> Order #{done.number} sent to the kitchen · {money(done.total)}</p>
              <div className="mt-2 flex gap-2">
                <button className="btn btn-ghost btn-sm" onClick={() => printSlip(done, "kitchen", settings)}><Printer className="h-4 w-4" /> Kitchen slip</button>
                <button className="btn btn-ghost btn-sm" onClick={() => printSlip(done, "receipt", settings)}><Printer className="h-4 w-4" /> Ticket</button>
              </div>
            </div>
          )}
        </aside>
      </div>

      {picking && <Options item={picking} onAdd={add} onClose={() => setPicking(null)} />}
    </>
  );
}
