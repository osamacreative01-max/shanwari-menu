"use client";

import { useStore } from "@/lib/store";
import { money } from "@/lib/utils";

export default function Reports() {
  const orders = useStore((s) => s.orders).filter((o) => o.status !== "rejected");
  const reset = useStore((s) => s.resetDemo);
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const today = orders.filter((o) => o.createdAt >= start.getTime());

  const sales = today.reduce((s, o) => s + o.total, 0);
  const vat = today.reduce((s, o) => s + o.vat, 0);
  const tips = today.reduce((s, o) => s + o.tip, 0);
  const avg = today.length ? Math.round(sales / today.length) : 0;
  const delivery = today.filter((o) => o.type === "delivery").length;

  const dishCount = new Map<string, number>();
  orders.forEach((o) => o.lines.forEach((l) => dishCount.set(l.name, (dishCount.get(l.name) ?? 0) + l.qty)));
  const top = [...dishCount.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6);
  const max = top[0]?.[1] ?? 1;

  const tiles = [
    { label: "Sales today", value: money(sales) },
    { label: "Orders today", value: String(today.length) },
    { label: "Average order", value: money(avg) },
    { label: "Delivery / collection", value: `${delivery} / ${today.length - delivery}` },
    { label: "VAT included", value: money(vat) },
    { label: "Tips for staff", value: money(tips) },
  ];

  return (
    <div className="max-w-5xl">
      <h1 className="font-display text-4xl font-semibold">Reports</h1>
      <p className="mt-1 text-muted">Today, from midnight.</p>
      <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {tiles.map((t) => (
          <div key={t.label} className="rounded-2xl bg-white p-5">
            <p className="text-sm text-muted">{t.label}</p>
            <p className="font-display mt-1 text-3xl font-semibold tabular-nums">{t.value}</p>
          </div>
        ))}
      </div>

      <section className="mt-10 rounded-2xl bg-white p-6">
        <h2 className="text-lg font-bold">Best sellers, all time</h2>
        {top.length === 0 ? (
          <p className="mt-3 text-muted">No orders yet.</p>
        ) : (
          <ul className="mt-4 space-y-3">
            {top.map(([name, n]) => (
              <li key={name} className="grid grid-cols-[180px_1fr_40px] items-center gap-3 text-sm">
                <span className="truncate font-semibold">{name}</span>
                <span className="h-3 rounded-full bg-ember" style={{ width: `${(n / max) * 100}%` }} />
                <span className="text-right tabular-nums">{n}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-10 rounded-2xl border border-line p-6">
        <h2 className="text-lg font-bold">Sample data</h2>
        <p className="mt-1 text-sm text-muted">Puts the menu, categories, settings and promo codes back to how the sample started. Orders are kept.</p>
        <button onClick={() => confirm("Reset the menu and settings to the sample? Your changes will be lost.") && reset()} className="btn btn-ghost btn-sm mt-4">Reset sample data</button>
      </section>
    </div>
  );
}
