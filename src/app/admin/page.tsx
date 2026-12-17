"use client";

import { useEffect, useRef, useState } from "react";
import { AlertTriangle, Bike, Store, MapPin, Phone, Printer, Utensils } from "lucide-react";
import { useStore } from "@/lib/store";
import { cx, money } from "@/lib/utils";
import type { Order, OrderStatus } from "@/lib/types";
import { printSlip } from "@/lib/print";

const AUTO_PRINT_KEY = "eo:auto-print";

/** "Just now", "12 min ago", "3 h ago", "2 days ago". */
const ago = (mins: number) =>
  mins < 1 ? "Just now" : mins < 60 ? `${mins} min ago` : mins < 1440 ? `${Math.floor(mins / 60)} h ${mins % 60 ? `${mins % 60} min ` : ""}ago` : `${Math.floor(mins / 1440)} day${mins >= 2880 ? "s" : ""} ago`;

const NEXT: Partial<Record<OrderStatus, { to: (o: Order) => OrderStatus; label: (o: Order) => string }>> = {
  new: { to: () => "accepted", label: () => "Accept" },
  accepted: { to: () => "preparing", label: () => "Start cooking" },
  preparing: { to: (o) => (o.type === "delivery" ? "out" : "ready"), label: (o) => (o.type === "delivery" ? "Hand to rider" : o.dineIn ? "Ready to serve" : "Ready to collect") },
  ready: { to: () => "completed", label: (o) => (o.dineIn ? "Served" : "Collected") },
  out: { to: () => "completed", label: () => "Delivered" },
};

const COLUMNS: { title: string; statuses: OrderStatus[] }[] = [
  { title: "New", statuses: ["new"] },
  { title: "In the kitchen", statuses: ["accepted", "preparing"] },
  { title: "Ready or on the road", statuses: ["ready", "out"] },
];

function beep() {
  try {
    const ctx = new AudioContext();
    [0, 0.18, 0.36].forEach((t) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.frequency.value = 880;
      g.gain.setValueAtTime(0.2, ctx.currentTime + t);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + t + 0.15);
      o.connect(g).connect(ctx.destination);
      o.start(ctx.currentTime + t);
      o.stop(ctx.currentTime + t + 0.16);
    });
  } catch {}
}

function payLabel(o: Order) {
  if (o.source === "counter") return o.paid ? `Paid · ${o.payment === "card" ? "card" : "cash"}` : `Unpaid · ${o.payment === "card" ? "card" : "cash"}`;
  if (o.source === "table") return "Pay at counter";
  return o.payment === "card" ? "Paid by card" : "Cash due";
}

function Ticket({ o, now, autoPrint }: { o: Order; now: number; autoPrint: boolean }) {
  const setStatus = useStore((s) => s.setOrderStatus);
  const setPaid = useStore((s) => s.setOrderPaid);
  const settings = useStore((s) => s.settings);
  const n = NEXT[o.status];
  const mins = Math.max(0, Math.round((now - o.createdAt) / 60000));
  return (
    <article className={cx("rounded-2xl bg-white p-4 shadow-sm", o.status === "new" && "ring-2 ring-ember")}>
      <header className="flex items-start justify-between gap-2">
        <div>
          <p className="font-display text-2xl font-semibold">#{o.number}</p>
          <p className="text-xs text-muted">{ago(mins)} · {o.slot === "ASAP" ? "ASAP" : `for ${o.slot}`}{o.source === "counter" ? " · counter" : o.source === "table" ? " · QR table" : ""}</p>
        </div>
        <span className={cx("flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold", o.type === "delivery" ? "bg-ember/10 text-ember-dark" : "bg-leaf/15 text-leaf")}>
          {o.type === "delivery" ? <Bike className="h-3.5 w-3.5" /> : o.dineIn ? <Utensils className="h-3.5 w-3.5" /> : <Store className="h-3.5 w-3.5" />}
          {o.type === "delivery" ? "delivery" : o.dineIn ? (o.table ? `table ${o.table}` : "eat in") : "takeaway"}
        </span>
      </header>
      <ul className="mt-3 space-y-1 text-sm">
        {o.lines.map((l) => (
          <li key={l.key}>
            <b>{l.qty}×</b> {l.name}
            {l.choices.length > 0 && <span className="block pl-5 text-xs text-muted">{l.choices.map((c) => c.label).join(", ")}</span>}
            {l.note && <span className="block pl-5 text-xs italic">“{l.note}”</span>}
          </li>
        ))}
      </ul>
      {o.allergyNote && (
        <p className="mt-3 flex gap-2 rounded-xl bg-red-50 p-2.5 text-xs font-bold text-red-700">
          <AlertTriangle className="h-4 w-4 shrink-0" /> Allergy: {o.allergyNote}
        </p>
      )}
      <div className="mt-3 space-y-0.5 border-t border-line pt-3 text-xs text-muted">
        <p className="font-semibold text-ink">{o.customer.name}</p>
        {o.customer.phone && (
          <a href={`tel:${o.customer.phone.replace(/[^\d+]/g, "")}`} className="flex w-fit items-center gap-1 font-semibold text-ink underline-offset-2 hover:underline">
            <Phone className="h-3 w-3" /> {o.customer.phone}
          </a>
        )}
        {o.customer.address && (
          <a
            href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${o.customer.address}, ${o.customer.postcode ?? ""}, France`)}`}
            target="_blank"
            rel="noreferrer"
            className="flex w-fit items-center gap-1 underline-offset-2 hover:underline"
          >
            <MapPin className="h-3 w-3" /> {o.customer.address}, {o.customer.postcode} · Map
          </a>
        )}
        <p className={cx(o.source === "counter" && !o.paid && "font-bold text-ember-dark")}>{money(o.total)} · {payLabel(o)}</p>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        {n && (
          <button
            onClick={() => {
              if (o.status === "new" && autoPrint) printSlip(o, "kitchen", settings);
              setStatus(o.id, n.to(o));
            }}
            className="btn btn-primary btn-sm flex-1"
          >
            {n.label(o)}
          </button>
        )}
        {o.status === "new" && (
          <button onClick={() => setStatus(o.id, "rejected")} className="btn btn-ghost btn-sm">Reject</button>
        )}
      </div>
      <div className="mt-2 flex flex-wrap gap-2">
        <button onClick={() => printSlip(o, "kitchen", settings)} className="btn btn-ghost btn-sm"><Printer className="h-3.5 w-3.5" /> Kitchen slip</button>
        <button onClick={() => printSlip(o, "receipt", settings)} className="btn btn-ghost btn-sm"><Printer className="h-3.5 w-3.5" /> Ticket</button>
        {o.source === "counter" && !o.paid && (
          <button onClick={() => setPaid(o.id, true)} className="btn btn-ghost btn-sm">Mark paid</button>
        )}
      </div>
    </article>
  );
}

export default function LiveOrders() {
  const orders = useStore((s) => s.orders);
  const newCount = orders.filter((o) => o.status === "new").length;
  const prev = useRef(newCount);
  const [sound, setSound] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  // Read on the client only: the dashboard renders after the login check.
  const [autoPrint, setAutoPrint] = useState(() => typeof window !== "undefined" && localStorage.getItem(AUTO_PRINT_KEY) === "1");
  const toggleAutoPrint = () => {
    setAutoPrint((v) => {
      localStorage.setItem(AUTO_PRINT_KEY, v ? "0" : "1");
      return !v;
    });
  };

  useEffect(() => {
    if (sound && newCount > prev.current) beep();
    prev.current = newCount;
  }, [newCount, sound]);
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(t);
  }, []);

  const settings = useStore((s) => s.settings);
  const done = orders.filter((o) => o.status === "completed" || o.status === "rejected").slice(0, 8);

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl font-semibold">Live orders</h1>
          <p className="mt-1 text-muted">New orders appear here instantly. Keep this screen open on the kitchen tablet.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={toggleAutoPrint} aria-pressed={autoPrint} className={cx("btn btn-sm", autoPrint ? "btn-primary" : "btn-ghost")}>
            <Printer className="h-4 w-4" /> {autoPrint ? "Print slip on Accept: on" : "Print slip on Accept: off"}
          </button>
          <button onClick={() => { setSound((v) => !v); if (!sound) beep(); }} className={cx("btn btn-sm", sound ? "btn-primary" : "btn-ghost")}>
            {sound ? "Sound alerts on" : "Turn on sound alerts"}
          </button>
        </div>
      </div>

      {orders.length === 0 && (
        <div className="mt-10 rounded-3xl border-2 border-dashed border-line p-12 text-center">
          <p className="font-display text-2xl font-semibold">No orders yet</p>
          <p className="mt-2 text-muted">Open the website in another tab, place a test order, and watch it land here.</p>
        </div>
      )}

      <div className="mt-8 grid gap-4 lg:grid-cols-3 xl:gap-5">
        {COLUMNS.map((c) => {
          const list = orders.filter((o) => c.statuses.includes(o.status));
          return (
            <section key={c.title} className="rounded-3xl bg-black/[0.03] p-4">
              <h2 className="mb-3 flex items-center justify-between px-1 font-bold">
                {c.title} <span className="text-sm text-muted">{list.length}</span>
              </h2>
              <div className="space-y-3">
                {list.map((o) => <Ticket key={o.id} o={o} now={now} autoPrint={autoPrint} />)}
              </div>
            </section>
          );
        })}
      </div>

      {done.length > 0 && (
        <section className="mt-10">
          <h2 className="font-bold">Recently finished</h2>
          <ul className="mt-3 divide-y divide-line rounded-2xl bg-white text-sm">
            {done.map((o) => (
              <li key={o.id} className="flex items-center justify-between gap-3 p-3">
                <span className="min-w-0 flex-1 truncate">#{o.number} · {o.customer.name}</span>
                <span className={o.status === "rejected" ? "text-ember-dark" : "text-muted"}>{o.status === "rejected" ? "Rejected" : money(o.total)}</span>
                {o.status !== "rejected" && (
                  <button onClick={() => printSlip(o, "receipt", settings)} className="flex items-center gap-1 rounded-full border border-line px-3 py-1.5 text-xs font-bold hover:bg-ink/5" aria-label={`Print ticket for order ${o.number}`}>
                    <Printer className="h-3.5 w-3.5" /> Ticket
                  </button>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
