"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import { useStore } from "@/lib/store";
import { cx, money } from "@/lib/utils";

export default function PromosAdmin() {
  const promos = useStore((s) => s.promos);
  const setPromos = useStore((s) => s.setPromos);
  const [code, setCode] = useState("");
  const [pct, setPct] = useState(10);
  const [min, setMin] = useState(0);
  const [err, setErr] = useState("");

  return (
    <div className="max-w-3xl">
      <h1 className="font-display text-4xl font-semibold">Promo codes</h1>
      <p className="mt-1 text-muted">Customers type these at checkout.</p>

      <ul className="mt-8 divide-y divide-line rounded-2xl bg-white">
        {promos.map((p, i) => (
          <li key={p.code} className="flex items-center gap-4 p-4">
            <span className="font-mono text-lg font-bold">{p.code}</span>
            <span className="text-sm text-muted">{p.percent}% off{p.minOrder ? `, min ${money(p.minOrder)}` : ""}</span>
            <button
              onClick={() => setPromos(promos.map((x, j) => (j === i ? { ...x, active: !x.active } : x)))}
              className={cx("ml-auto rounded-full px-3 py-1.5 text-xs font-bold", p.active ? "bg-leaf/15 text-leaf" : "bg-ink/5 text-muted")}
            >
              {p.active ? "Active" : "Paused"}
            </button>
            <button aria-label={`Delete ${p.code}`} onClick={() => setPromos(promos.filter((_, j) => j !== i))} className="grid h-10 w-10 place-items-center rounded-full hover:bg-ink/5">
              <Trash2 className="h-4 w-4" />
            </button>
          </li>
        ))}
      </ul>

      <form
        className="mt-8 grid gap-3 rounded-2xl bg-white p-5 sm:grid-cols-[1fr_120px_140px_auto] sm:items-end"
        onSubmit={(e) => {
          e.preventDefault();
          const c = code.trim().toUpperCase();
          if (!/^[A-Z0-9]{3,16}$/.test(c)) return setErr("Use 3–16 letters or numbers.");
          if (promos.some((p) => p.code === c)) return setErr("That code already exists.");
          setPromos([...promos, { code: c, percent: pct, minOrder: Math.round(min * 100), active: true }]);
          setCode("");
          setErr("");
        }}
      >
        <div>
          <label className="label" htmlFor="code">New code</label>
          <input id="code" className="field uppercase" value={code} onChange={(e) => setCode(e.target.value)} placeholder="SUMMER15" />
        </div>
        <div>
          <label className="label" htmlFor="pct">% off</label>
          <input id="pct" type="number" min="1" max="100" className="field" value={pct || ""} onChange={(e) => setPct(Number(e.target.value))} />
        </div>
        <div>
          <label className="label" htmlFor="min">Min order (€)</label>
          <input id="min" type="number" min="0" className="field" value={min || ""} placeholder="0" onChange={(e) => setMin(Number(e.target.value))} />
        </div>
        <button className="btn btn-primary">Add code</button>
        {err && <p className="text-sm font-semibold text-ember-dark sm:col-span-4">{err}</p>}
      </form>
    </div>
  );
}
