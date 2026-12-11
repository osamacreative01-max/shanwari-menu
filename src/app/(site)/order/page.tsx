"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Check } from "lucide-react";
import { useHydrated, useStore } from "@/lib/store";
import { cx, gbp } from "@/lib/utils";
import type { Order, OrderStatus } from "@/lib/types";

/** Fetches the order from the server and checks again every 5 seconds. undefined = loading, null = not found. */
function useTrackedOrder(id?: string) {
  const [order, setOrder] = useState<Order | null | undefined>(undefined);
  useEffect(() => {
    if (!id) return;
    let live = true;
    const load = () =>
      fetch(`/api/orders/${id}`, { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : { order: null }))
        .then((d) => live && setOrder(d.order ?? null))
        .catch(() => {});
    load();
    const t = setInterval(load, 5000);
    return () => {
      live = false;
      clearInterval(t);
    };
  }, [id]);
  return id ? order : null;
}

const FLOW: Record<"delivery" | "collection", { s: OrderStatus; label: string }[]> = {
  delivery: [
    { s: "new", label: "Order sent" },
    { s: "accepted", label: "Accepted" },
    { s: "preparing", label: "On the grill" },
    { s: "out", label: "Out for delivery" },
    { s: "completed", label: "Delivered" },
  ],
  collection: [
    { s: "new", label: "Order sent" },
    { s: "accepted", label: "Accepted" },
    { s: "preparing", label: "On the grill" },
    { s: "ready", label: "Ready to collect" },
    { s: "completed", label: "Collected" },
  ],
};

export default function OrderPage() {
  const hydrated = useHydrated();
  const lastId = useStore((s) => s.lastOrderId);
  const settings = useStore((s) => s.settings);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);
  const order = useTrackedOrder(hydrated ? lastId : undefined);
  if (!hydrated || order === undefined) return <div className="min-h-[70vh]" />;

  if (!order)
    return (
      <section className="wrap grid min-h-[70vh] place-items-center text-center">
        <div>
          <h1 className="font-display text-5xl font-semibold">No order to track yet</h1>
          <p className="mt-3 text-muted">Once you place an order, its progress shows here and updates on its own.</p>
          <Link href="/menu" className="btn btn-primary mt-6">Browse the menu</Link>
        </div>
      </section>
    );

  const steps = FLOW[order.type];
  const idx = steps.findIndex((x) => x.s === order.status);
  const eta = new Date(order.createdAt + (order.type === "delivery" ? settings.deliveryMinutes : settings.prepMinutes) * 60000);

  return (
    <section className="wrap max-w-3xl py-16">
      <p className="font-semibold text-ember">Order #{order.number}</p>
      <h1 className="font-display mt-2 text-[clamp(2.4rem,5vw,3.8rem)] font-semibold leading-tight">
        {order.status === "rejected"
          ? "Sorry, we couldn’t take this order"
          : order.status === "completed"
            ? "Enjoy your meal"
            : `Thanks, ${order.customer.name.split(" ")[0]}. ${order.slot === "ASAP" ? `Expected around ${eta.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}` : `Booked for ${order.slot}`}.`}
      </h1>
      {order.status === "rejected" ? (
        <p className="mt-4 text-muted">You haven’t been charged. Please call the restaurant if you have any questions.</p>
      ) : (
        <ol className="mt-10 space-y-0" aria-label="Order progress">
          {steps.map((step, i) => {
            const done = i <= idx;
            return (
              <li key={step.s} className="flex gap-4">
                <div className="flex flex-col items-center">
                  <span className={cx("grid h-9 w-9 place-items-center rounded-full border-2", done ? "border-ember bg-ember text-white" : "border-line bg-white")}>
                    {done && <Check className="h-4 w-4" />}
                  </span>
                  {i < steps.length - 1 && <span className={cx("h-10 w-0.5", i < idx ? "bg-ember" : "bg-line")} />}
                </div>
                <p className={cx("pt-1.5 text-lg", i === idx ? "font-bold" : done ? "" : "text-muted")}>{step.label}</p>
              </li>
            );
          })}
        </ol>
      )}
      <div className="mt-10 rounded-3xl bg-paper p-6">
        <h2 className="font-display text-2xl font-semibold">Receipt</h2>
        <ul className="mt-3 divide-y divide-line text-sm">
          {order.lines.map((l) => (
            <li key={l.key} className="flex justify-between py-2.5">
              <span><b>{l.qty}×</b> {l.name}{l.choices.length > 0 && <span className="text-muted"> · {l.choices.map((c) => c.label).join(", ")}</span>}</span>
              <span className="tabular-nums">{gbp(l.unitPrice * l.qty)}</span>
            </li>
          ))}
        </ul>
        <dl className="mt-3 space-y-1 border-t border-line pt-3 text-sm">
          {order.discount > 0 && <div className="flex justify-between"><dt>Discount</dt><dd>−{gbp(order.discount)}</dd></div>}
          {order.deliveryFee > 0 && <div className="flex justify-between"><dt>Delivery</dt><dd>{gbp(order.deliveryFee)}</dd></div>}
          {order.tip > 0 && <div className="flex justify-between"><dt>Tip</dt><dd>{gbp(order.tip)}</dd></div>}
          <div className="flex justify-between text-base font-bold"><dt>Total paid</dt><dd>{gbp(order.total)}</dd></div>
          <div className="flex justify-between text-xs text-muted"><dt>Includes VAT</dt><dd>{gbp(order.vat)}</dd></div>
        </dl>
      </div>
      <p className="mt-6 text-sm text-muted">This page updates by itself. Try it: open the restaurant dashboard in another tab and move the order along.</p>
    </section>
  );
}
