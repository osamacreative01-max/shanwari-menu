"use client";

import { Plus, Trash2 } from "lucide-react";
import { useStore } from "@/lib/store";
import type { DeliveryZone } from "@/lib/types";

function Toggle({ label, hint, checked, onChange }: { label: string; hint?: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex min-h-14 cursor-pointer items-center justify-between gap-4 rounded-2xl bg-white px-4 py-3">
      <span>
        <span className="block font-semibold">{label}</span>
        {hint && <span className="block text-xs text-muted">{hint}</span>}
      </span>
      <input type="checkbox" className="h-5 w-5 accent-[var(--ember)]" checked={checked} onChange={(e) => onChange(e.target.checked)} />
    </label>
  );
}

export default function SettingsAdmin() {
  const s = useStore((st) => st.settings);
  const update = useStore((st) => st.updateSettings);
  const setZone = (i: number, p: Partial<DeliveryZone>) => update({ zones: s.zones.map((z, j) => (j === i ? { ...z, ...p } : z)) });
  const euros = (v: string) => Math.round(Number(v) * 100);

  return (
    <div className="max-w-4xl">
      <h1 className="font-display text-4xl font-semibold">Hours and delivery</h1>
      <p className="mt-1 text-muted">Saved automatically.</p>

      <section className="mt-8">
        <h2 className="mb-3 text-lg font-bold">Taking orders</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <Toggle label="Pause new orders" hint="For a busy Friday or a kitchen problem" checked={s.busy} onChange={(v) => update({ busy: v })} />
          <Toggle label="Delivery" checked={s.acceptDelivery} onChange={(v) => update({ acceptDelivery: v })} />
          <Toggle label="Collection" checked={s.acceptCollection} onChange={(v) => update({ acceptCollection: v })} />
          <Toggle label="Cash payments" checked={s.acceptCash} onChange={(v) => update({ acceptCash: v })} />
          <Toggle label="Pizza deals (1+1 free collection, 2nd -50% / 3rd free delivery)" hint="Applied automatically in the basket" checked={s.pizzaDeals} onChange={(v) => update({ pizzaDeals: v })} />
          <Toggle label="Sample only: take orders when closed" hint="Lets you test the checkout at any hour" checked={s.demoAlwaysOpen} onChange={(v) => update({ demoAlwaysOpen: v })} />
        </div>
        <div className="mt-3 grid max-w-md grid-cols-2 gap-3">
          <div>
            <label className="label" htmlFor="prep">Collection time (min)</label>
            <input id="prep" type="number" min="5" className="field" value={s.prepMinutes} onChange={(e) => update({ prepMinutes: Number(e.target.value) })} />
          </div>
          <div>
            <label className="label" htmlFor="del">Delivery time (min)</label>
            <input id="del" type="number" min="10" className="field" value={s.deliveryMinutes} onChange={(e) => update({ deliveryMinutes: Number(e.target.value) })} />
          </div>
        </div>
      </section>

      <section className="mt-10">
        <h2 className="mb-3 text-lg font-bold">Opening hours</h2>
        <div className="divide-y divide-line rounded-2xl bg-white">
          {s.hours.map((h, i) => (
            <div key={h.day} className="flex flex-wrap items-center gap-3 p-3">
              <span className="w-28 font-semibold">{h.day}</span>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={!h.closed} onChange={(e) => update({ hours: s.hours.map((x, j) => (j === i ? { ...x, closed: !e.target.checked } : x)) })} /> Open
              </label>
              <input aria-label={`${h.day} opens`} type="time" disabled={h.closed} className="field !min-h-10 !w-32" value={h.open} onChange={(e) => update({ hours: s.hours.map((x, j) => (j === i ? { ...x, open: e.target.value } : x)) })} />
              <span className="text-muted">to</span>
              <input aria-label={`${h.day} closes`} type="time" disabled={h.closed} className="field !min-h-10 !w-32" value={h.close} onChange={(e) => update({ hours: s.hours.map((x, j) => (j === i ? { ...x, close: e.target.value } : x)) })} />
            </div>
          ))}
        </div>
      </section>

      <section className="mt-10">
        <h2 className="mb-1 text-lg font-bold">Delivery zones</h2>
        <p className="mb-3 text-sm text-muted">List the postcodes you deliver to, separated by commas (80000, 80080…).</p>
        <div className="space-y-3">
          {s.zones.map((z, i) => (
            <div key={z.id} className="grid gap-3 rounded-2xl bg-white p-4 sm:grid-cols-[1fr_1.4fr_auto]">
              <div>
                <label className="label" htmlFor={`zn-${i}`}>Zone name</label>
                <input id={`zn-${i}`} className="field" value={z.name} onChange={(e) => setZone(i, { name: e.target.value })} />
              </div>
              <div>
                <label className="label" htmlFor={`zc-${i}`}>Postcode areas</label>
                <input id={`zc-${i}`} className="field uppercase" value={z.outwardCodes.join(", ")} onChange={(e) => setZone(i, { outwardCodes: e.target.value.split(/[,\s]+/).filter(Boolean).map((x) => x.toUpperCase()) })} />
              </div>
              <button aria-label={`Remove ${z.name}`} onClick={() => update({ zones: s.zones.filter((_, j) => j !== i) })} className="grid h-11 w-11 place-items-center self-end rounded-full hover:bg-ink/5"><Trash2 className="h-4 w-4" /></button>
              <div className="grid grid-cols-3 gap-3 sm:col-span-3">
                <div>
                  <label className="label" htmlFor={`zf-${i}`}>Fee (€)</label>
                  <input id={`zf-${i}`} type="number" step="0.01" min="0" className="field" value={z.fee ? z.fee / 100 : ""} placeholder="0 (free)" onChange={(e) => setZone(i, { fee: euros(e.target.value) })} />
                </div>
                <div>
                  <label className="label" htmlFor={`zm-${i}`}>Minimum order (€)</label>
                  <input id={`zm-${i}`} type="number" step="0.01" min="0" className="field" value={z.minOrder ? z.minOrder / 100 : ""} placeholder="0" onChange={(e) => setZone(i, { minOrder: euros(e.target.value) })} />
                </div>
                <div>
                  <label className="label" htmlFor={`zx-${i}`}>Free over (€)</label>
                  <input id={`zx-${i}`} type="number" step="0.01" min="0" className="field" value={z.freeOver ? z.freeOver / 100 : ""} onChange={(e) => setZone(i, { freeOver: e.target.value ? euros(e.target.value) : undefined })} />
                </div>
              </div>
            </div>
          ))}
        </div>
        <button onClick={() => update({ zones: [...s.zones, { id: Math.random().toString(36).slice(2, 7), name: "New zone", outwardCodes: [], fee: 299, minOrder: 1500 }] })} className="btn btn-ghost btn-sm mt-3">
          <Plus className="h-4 w-4" /> Add zone
        </button>
      </section>
    </div>
  );
}
