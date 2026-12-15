"use client";

import { useEffect, useMemo, useState } from "react";
import { Download } from "lucide-react";
import { useStore } from "@/lib/store";
import { cx, money } from "@/lib/utils";
import { downloadFile, euros, toCsv } from "@/lib/csv";
import type { OrderStatus, OrderType } from "@/lib/types";

type ReportOrder = {
  id: string;
  number: number;
  createdAt: number;
  status: OrderStatus;
  type: OrderType;
  payment: "card" | "cash";
  subtotal: number;
  deliveryFee: number;
  discount: number;
  total: number;
  vat: number;
  customer: string;
  lines: { name: string; qty: number; unitPrice: number }[];
};

type PeriodKey = "today" | "yesterday" | "week" | "month" | "lastMonth" | "custom";
const PERIODS: { key: PeriodKey; label: string }[] = [
  { key: "today", label: "Today" },
  { key: "yesterday", label: "Yesterday" },
  { key: "week", label: "This week" },
  { key: "month", label: "This month" },
  { key: "lastMonth", label: "Last month" },
  { key: "custom", label: "Choose dates" },
];

const DAY = 86_400_000;
const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const isoDay = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const parseDay = (s: string) => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
};

/** [from, to) in local time for a period. Weeks start on Monday, as in France. */
function rangeFor(key: PeriodKey, custom: { from: string; to: string }): [Date, Date] {
  const today = startOfDay(new Date());
  switch (key) {
    case "today":
      return [today, addDays(today, 1)];
    case "yesterday":
      return [addDays(today, -1), today];
    case "week": {
      const back = (today.getDay() + 6) % 7;
      return [addDays(today, -back), addDays(today, 1)];
    }
    case "month":
      return [new Date(today.getFullYear(), today.getMonth(), 1), addDays(today, 1)];
    case "lastMonth":
      return [new Date(today.getFullYear(), today.getMonth() - 1, 1), new Date(today.getFullYear(), today.getMonth(), 1)];
    case "custom":
      return [parseDay(custom.from), addDays(parseDay(custom.to), 1)];
  }
}

const fmtDay = (d: Date) => d.toLocaleDateString("fr-FR", { day: "numeric", month: "short" });

export default function Reports() {
  const reset = useStore((s) => s.resetDemo);
  const [period, setPeriod] = useState<PeriodKey>("today");
  const [custom, setCustom] = useState(() => {
    const t = startOfDay(new Date());
    return { from: isoDay(addDays(t, -6)), to: isoDay(t) };
  });
  const [from, to] = useMemo(() => rangeFor(period, custom), [period, custom]);
  const customValid = period !== "custom" || (custom.from && custom.to && custom.from <= custom.to);

  // The answer is kept with the period it belongs to; a different period means "loading".
  const key = `${from.getTime()}-${to.getTime()}`;
  const [result, setResult] = useState<{ key: string; orders?: ReportOrder[]; error?: string } | null>(null);
  const orders = result?.key === key ? (result.orders ?? null) : null;
  const error = result?.key === key ? (result.error ?? "") : "";

  useEffect(() => {
    if (!customValid) return;
    let live = true;
    fetch(`/api/admin/reports?from=${from.getTime()}&to=${to.getTime()}`, { cache: "no-store" })
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) throw new Error(d.error || "Couldn’t load the report.");
        if (live) setResult({ key, orders: d.orders });
      })
      .catch((e) => live && setResult({ key, error: (e as Error).message }));
    return () => {
      live = false;
    };
  }, [from, to, key, customValid]);

  const valid = useMemo(() => (orders ?? []).filter((o) => o.status !== "rejected"), [orders]);
  const sales = valid.reduce((s, o) => s + o.total, 0);
  const vat = valid.reduce((s, o) => s + o.vat, 0);
  const discounts = valid.reduce((s, o) => s + o.discount, 0);
  const avg = valid.length ? Math.round(sales / valid.length) : 0;
  const delivery = valid.filter((o) => o.type === "delivery").length;
  const rejected = (orders ?? []).length - valid.length;

  // One bar per hour for a single day, otherwise one bar per day.
  const days = Math.round((to.getTime() - from.getTime()) / DAY);
  const bars = useMemo(() => {
    if (days <= 1) {
      const b = Array.from({ length: 24 }, (_, h) => ({ label: `${h}h`, value: 0 }));
      valid.forEach((o) => (b[new Date(o.createdAt).getHours()].value += o.total));
      // Keep only opening-ish hours that had sales, plus a margin, so the chart isn't mostly empty.
      const used = b.map((x, i) => (x.value ? i : -1)).filter((i) => i >= 0);
      const lo = used.length ? Math.max(0, Math.min(...used) - 1) : 10;
      const hi = used.length ? Math.min(23, Math.max(...used) + 1) : 23;
      return b.slice(lo, hi + 1);
    }
    const b = Array.from({ length: days }, (_, i) => ({ label: fmtDay(addDays(from, i)), value: 0 }));
    valid.forEach((o) => {
      const i = Math.floor((startOfDay(new Date(o.createdAt)).getTime() - from.getTime()) / DAY);
      if (b[i]) b[i].value += o.total;
    });
    return b;
  }, [valid, days, from]);
  const barMax = Math.max(1, ...bars.map((b) => b.value));

  const dishCount = new Map<string, { qty: number; sales: number }>();
  valid.forEach((o) =>
    o.lines.forEach((l) => {
      const d = dishCount.get(l.name) ?? { qty: 0, sales: 0 };
      d.qty += l.qty;
      d.sales += l.qty * l.unitPrice;
      dishCount.set(l.name, d);
    }),
  );
  const top = [...dishCount.entries()].sort((a, b) => b[1].qty - a[1].qty).slice(0, 8);
  const topMax = top[0]?.[1].qty ?? 1;

  const tiles = [
    { label: "Sales", value: money(sales) },
    { label: "Orders", value: String(valid.length) },
    { label: "Average order", value: money(avg) },
    { label: "Delivery / collection", value: `${delivery} / ${valid.length - delivery}` },
    { label: "VAT included", value: money(vat) },
    { label: "Discounts given", value: money(discounts) },
  ];

  const label =
    days <= 1
      ? from.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" })
      : `${from.toLocaleDateString("fr-FR", { day: "numeric", month: "long" })} – ${addDays(to, -1).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}`;

  const exportCsv = () => {
    const rows: (string | number)[][] = [
      ["N°", "Date", "Heure", "Client", "Type", "Paiement", "Statut", "Articles", "Sous-total (€)", "Livraison (€)", "Remises (€)", "Total TTC (€)", "dont TVA (€)"],
      ...(orders ?? []).map((o) => {
        const d = new Date(o.createdAt);
        return [
          o.number,
          d.toLocaleDateString("fr-FR"),
          d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }),
          o.customer,
          o.type === "delivery" ? "Livraison" : "À emporter",
          o.payment === "card" ? "Carte" : "Espèces",
          o.status === "rejected" ? "Refusée" : o.status,
          o.lines.map((l) => `${l.qty} x ${l.name}`).join(", "),
          euros(o.subtotal),
          euros(o.deliveryFee),
          euros(o.discount),
          euros(o.total),
          euros(o.vat),
        ];
      }),
    ];
    downloadFile(`ventes-${isoDay(from)}-au-${isoDay(addDays(to, -1))}.csv`, toCsv(rows));
  };

  return (
    <div className="max-w-5xl">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl font-semibold">Reports</h1>
          <p className="mt-1 capitalize text-muted">{label}</p>
        </div>
        <button onClick={exportCsv} disabled={!orders?.length} className="btn btn-ghost btn-sm">
          <Download className="h-4 w-4" /> Download orders (Excel)
        </button>
      </div>

      <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label="Period">
        {PERIODS.map((p) => (
          <button
            key={p.key}
            onClick={() => setPeriod(p.key)}
            aria-pressed={period === p.key}
            className={cx(
              "min-h-10 rounded-full px-4 text-sm font-semibold transition",
              period === p.key ? "bg-ink text-white" : "bg-white text-ink hover:bg-ink/10",
            )}
          >
            {p.label}
          </button>
        ))}
      </div>

      {period === "custom" && (
        <div className="mt-4 flex flex-wrap items-end gap-3">
          <label className="text-sm font-semibold">
            From
            <input type="date" className="field mt-1" value={custom.from} max={custom.to} onChange={(e) => setCustom((c) => ({ ...c, from: e.target.value }))} />
          </label>
          <label className="text-sm font-semibold">
            To
            <input type="date" className="field mt-1" value={custom.to} min={custom.from} onChange={(e) => setCustom((c) => ({ ...c, to: e.target.value }))} />
          </label>
          {!customValid && <p className="pb-3 text-sm font-semibold text-ember-dark">Pick a start date before the end date.</p>}
        </div>
      )}

      {error && <p role="alert" className="mt-6 rounded-2xl bg-red-600 p-4 text-sm font-semibold text-white">{error}</p>}

      <div className={cx("mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3", !orders && !error && "animate-pulse opacity-60")}>
        {tiles.map((t) => (
          <div key={t.label} className="rounded-2xl bg-white p-5">
            <p className="text-sm text-muted">{t.label}</p>
            <p className="font-display mt-1 text-3xl font-semibold tabular-nums">{orders ? t.value : "…"}</p>
          </div>
        ))}
      </div>
      {rejected > 0 && <p className="mt-3 text-sm text-muted">{rejected} rejected order{rejected > 1 ? "s" : ""} not counted.</p>}

      <section className="mt-10 rounded-2xl bg-white p-6">
        <h2 className="text-lg font-bold">{days <= 1 ? "Sales by hour" : "Sales by day"}</h2>
        {orders && valid.length === 0 ? (
          <p className="mt-3 text-muted">No orders in this period.</p>
        ) : (
          <div className="mt-6 overflow-x-auto">
            <div className="flex h-56 min-w-full items-end gap-1.5" style={{ width: bars.length > 31 ? bars.length * 18 : undefined }}>
              {bars.map((b, i) => (
                <div key={i} className="group relative flex h-full min-w-3 flex-1 flex-col justify-end">
                  <span className="pointer-events-none absolute -top-7 left-1/2 z-10 hidden -translate-x-1/2 whitespace-nowrap rounded-md bg-ink px-2 py-1 text-xs font-semibold text-white group-hover:block">
                    {b.label}: {money(b.value)}
                  </span>
                  <span className={cx("w-full rounded-t-md", b.value ? "bg-ember" : "bg-line")} style={{ height: `${Math.max(b.value ? 4 : 1, (b.value / barMax) * 100)}%` }} />
                </div>
              ))}
            </div>
            <div className="mt-2 flex gap-1.5 text-[11px] text-muted" style={{ width: bars.length > 31 ? bars.length * 18 : undefined }}>
              {bars.map((b, i) => (
                <span key={i} className="min-w-3 flex-1 truncate text-center">
                  {bars.length <= 16 || i % Math.ceil(bars.length / 10) === 0 ? b.label : ""}
                </span>
              ))}
            </div>
          </div>
        )}
      </section>

      <section className="mt-10 rounded-2xl bg-white p-6">
        <h2 className="text-lg font-bold">Best sellers in this period</h2>
        {top.length === 0 ? (
          <p className="mt-3 text-muted">No orders yet.</p>
        ) : (
          <ul className="mt-4 space-y-3">
            {top.map(([name, d]) => (
              <li key={name} className="grid grid-cols-[minmax(0,180px)_1fr_auto] items-center gap-3 text-sm">
                <span className="truncate font-semibold">{name}</span>
                <span className="h-3 rounded-full bg-ember" style={{ width: `${(d.qty / topMax) * 100}%` }} />
                <span className="text-right tabular-nums">
                  {d.qty} · {money(d.sales)}
                </span>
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
