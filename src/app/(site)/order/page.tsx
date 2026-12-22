"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Check, MapPin, Phone, Star } from "lucide-react";
import { useHydrated, useStore } from "@/lib/store";
import { cx, money, restaurantMinutes } from "@/lib/utils";
import type { Order, OrderStatus } from "@/lib/types";

/** Time the order should be ready or at the door: the chosen slot, or order time + the usual minutes. */
function etaOf(order: Order, minutes: number) {
  if (order.slot && order.slot !== "ASAP" && /^\d{1,2}:\d{2}$/.test(order.slot)) {
    // The slot is Paris time: count from the order time, read on the Paris clock.
    const [h, m] = order.slot.split(":").map(Number);
    let diff = h * 60 + m - restaurantMinutes(order.createdAt);
    if (diff < -60) diff += 24 * 60; // slot after midnight
    return order.createdAt + diff * 60_000;
  }
  return order.createdAt + minutes * 60_000;
}

/** "≈ 12 min" counting down every 15 s; past the time it says it is nearly there. */
function Countdown({ at, label }: { at: number; label: string }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 15_000);
    return () => clearInterval(t);
  }, []);
  const mins = Math.ceil((at - now) / 60_000);
  return (
    <div className="mt-8 flex items-center gap-4 rounded-[22px] bg-ink p-5 text-white" aria-live="polite">
      <span className="relative grid h-14 w-14 shrink-0 place-items-center rounded-full bg-ember">
        <span className="absolute inset-0 animate-ping rounded-full bg-ember/50 [animation-duration:2.4s]" aria-hidden />
        <span className="relative font-display text-xl font-semibold tabular-nums">{mins > 0 ? mins : "…"}</span>
      </span>
      <p>
        <span className="block text-sm text-white/70">{label}</span>
        <span className="font-display text-2xl font-semibold">
          {mins > 90 ? `vers ${new Date(at).toLocaleTimeString("fr-FR", { timeZone: "Europe/Paris", hour: "2-digit", minute: "2-digit" })}` : mins > 0 ? `≈ ${mins} min` : "D’une minute à l’autre"}
        </span>
      </p>
    </div>
  );
}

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

const FLOW: Record<"delivery" | "collection" | "table", { s: OrderStatus; label: string }[]> = {
  delivery: [
    { s: "new", label: "Commande envoyée" },
    { s: "accepted", label: "Acceptée" },
    { s: "preparing", label: "En préparation" },
    { s: "out", label: "En livraison" },
    { s: "completed", label: "Livrée" },
  ],
  collection: [
    { s: "new", label: "Commande envoyée" },
    { s: "accepted", label: "Acceptée" },
    { s: "preparing", label: "En préparation" },
    { s: "ready", label: "Prête à retirer" },
    { s: "completed", label: "Retirée" },
  ],
  table: [
    { s: "new", label: "Commande envoyée" },
    { s: "accepted", label: "Acceptée" },
    { s: "preparing", label: "En préparation" },
    { s: "ready", label: "Prête, on vous l’apporte" },
    { s: "completed", label: "Servie" },
  ],
};

/** After the order is done the customer can leave a star rating and a comment, once. */
function Feedback({ order }: { order: Order }) {
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState<Order["feedback"]>();
  const done = order.feedback ?? sent;

  if (done)
    return (
      <div className="mt-10 rounded-3xl bg-paper p-6">
        <h2 className="font-display text-2xl font-semibold">Merci pour votre avis !</h2>
        <p className="mt-2 flex gap-0.5 text-ember" aria-label={`${done.rating} sur 5`}>
          {[1, 2, 3, 4, 5].map((n) => (
            <Star key={n} className={cx("h-5 w-5", n <= done.rating ? "fill-current" : "text-line")} />
          ))}
        </p>
        {done.comment && <p className="mt-2 text-sm text-muted">« {done.comment} »</p>}
      </div>
    );

  return (
    <form
      className="mt-10 rounded-3xl bg-paper p-6"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!rating) return setError("Choisissez une note de 1 à 5 étoiles.");
        setBusy(true);
        setError("");
        const res = await fetch(`/api/orders/${order.id}/feedback`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ rating, comment }),
        });
        const d = await res.json().catch(() => ({}));
        setBusy(false);
        if (res.ok) setSent(d.feedback);
        else setError(d.error || "Votre avis n’a pas pu être envoyé.");
      }}
    >
      <h2 className="font-display text-2xl font-semibold">Votre avis compte</h2>
      <p className="mt-1 text-sm text-muted">Comment s’est passée votre commande ?</p>
      <div className="mt-4 flex gap-1" role="radiogroup" aria-label="Note" onMouseLeave={() => setHover(0)}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={rating === n}
            aria-label={`${n} étoile${n > 1 ? "s" : ""}`}
            onClick={() => setRating(n)}
            onMouseEnter={() => setHover(n)}
            className="grid h-11 w-11 place-items-center rounded-full text-ember transition hover:scale-110"
          >
            <Star className={cx("h-8 w-8", n <= (hover || rating) ? "fill-current" : "text-line")} />
          </button>
        ))}
      </div>
      <label htmlFor="fb" className="label mt-4">Un commentaire ? (facultatif)</label>
      <textarea id="fb" rows={3} maxLength={500} className="field" value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Goût, cuisson, livraison…" />
      <p className="mt-1.5 text-xs text-muted">Votre commentaire peut être affiché sur notre site, avec votre prénom et l’initiale de votre nom seulement.</p>
      {error && <p role="alert" className="mt-2 text-sm font-semibold text-ember-dark">{error}</p>}
      <button className="btn btn-primary mt-4" disabled={busy}>{busy ? "Envoi…" : "Envoyer mon avis"}</button>
    </form>
  );
}

export default function OrderPage() {
  const hydrated = useHydrated();
  const lastId = useStore((s) => s.lastOrderId);
  const settings = useStore((s) => s.settings);
  // /order?id=… opens a past order (from "Mes commandes"); otherwise the last one placed here.
  const qid = hydrated ? new URLSearchParams(window.location.search).get("id") : null;
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);
  const order = useTrackedOrder(hydrated ? (qid ?? lastId) : undefined);
  if (!hydrated || order === undefined) return <div className="min-h-[70vh]" />;

  if (!order)
    return (
      <section className="wrap grid min-h-[70vh] place-items-center text-center">
        <div>
          <h1 className="font-display text-5xl font-semibold">Aucune commande à suivre</h1>
          <p className="mt-3 text-muted">Après votre commande, son avancement s’affiche ici et se met à jour tout seul.</p>
          <Link href="/menu" className="btn btn-primary mt-6">Voir la carte</Link>
        </div>
      </section>
    );

  const steps = FLOW[order.dineIn ? "table" : order.type];
  const idx = steps.findIndex((x) => x.s === order.status);
  const etaAt = etaOf(order, order.type === "delivery" ? settings.deliveryMinutes : settings.prepMinutes);
  const eta = new Date(etaAt);
  const waitLabel = order.dineIn ? "Servie à votre table dans" : order.type === "delivery" ? (order.status === "out" ? "Le livreur arrive dans" : "Livrée chez vous dans") : "Prête à retirer dans";
  const counting = order.status !== "rejected" && order.status !== "completed" && !(order.status === "ready" && !order.dineIn);

  return (
    <section className="wrap max-w-3xl py-16">
      <p className="font-semibold text-ember">Commande n° {order.number}{order.dineIn && order.table ? ` · Table ${order.table}` : ""}</p>
      <h1 className="font-display mt-2 text-[clamp(2.4rem,5vw,3.8rem)] font-semibold leading-tight">
        {order.status === "rejected"
          ? "Désolé, nous n’avons pas pu accepter cette commande"
          : order.status === "completed"
            ? "Bon appétit !"
            : `Merci ${order.customer.name.split(" ")[0]} ! ${order.slot === "ASAP" ? `Prévue vers ${eta.toLocaleTimeString("fr-FR", { timeZone: "Europe/Paris", hour: "2-digit", minute: "2-digit" })}` : `Prévue pour ${order.slot}`}.`}
      </h1>
      {order.status === "rejected" ? (
        <p className="mt-4 text-muted">Vous n’avez rien payé. Pour toute question, appelez le restaurant{settings.phone ? <> au <a className="font-semibold underline" href={`tel:${settings.phone.replace(/[^\d+]/g, "")}`}>{settings.phone}</a></> : ""}.</p>
      ) : (
        <>
          {counting && <Countdown at={etaAt} label={waitLabel} />}
          <ol className="mt-10 space-y-0" aria-label="Avancement de la commande">
            {steps.map((step, i) => {
              const done = i <= idx;
              const current = i === idx && order.status !== "completed";
              return (
                <li key={step.s} className="flex gap-4" aria-current={current ? "step" : undefined}>
                  <div className="flex flex-col items-center">
                    <span
                      className={cx(
                        "relative grid h-9 w-9 place-items-center rounded-full border-2 transition-colors duration-500",
                        done ? "border-ember bg-ember text-white" : "border-line bg-white",
                      )}
                    >
                      {current && <span className="absolute -inset-1.5 animate-ping rounded-full border-2 border-ember/40 [animation-duration:2s]" aria-hidden />}
                      {done && <Check className="step-check h-4 w-4" />}
                    </span>
                    {i < steps.length - 1 && (
                      <span className="relative h-10 w-0.5 overflow-hidden bg-line">
                        <span
                          className="absolute inset-0 origin-top bg-ember transition-transform duration-700 ease-out"
                          style={{ transform: `scaleY(${i < idx ? 1 : 0})` }}
                        />
                      </span>
                    )}
                  </div>
                  <p className={cx("pt-1.5 text-lg transition-colors", i === idx ? "font-bold" : done ? "" : "text-muted")}>
                    {step.label}
                    {current && <span className="ml-2 inline-block rounded-full bg-ember/10 px-2.5 py-0.5 align-middle text-xs font-bold text-ember">En cours</span>}
                  </p>
                </li>
              );
            })}
          </ol>
        </>
      )}
      {order.status !== "rejected" && order.status !== "completed" && (
        <div className="mt-10 grid gap-3 sm:grid-cols-2">
          <p className="flex gap-3 rounded-2xl bg-white p-4 text-sm">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-ember" />
            <span>
              {order.dineIn ? (
                <>Servie à votre table{order.table ? ` (table ${order.table})` : ""}.</>
              ) : order.type === "delivery" ? (
                <>Livraison au <b>{order.customer.address}{order.customer.postcode ? `, ${order.customer.postcode}` : ""}</b></>
              ) : (
                <>À retirer au <b>{settings.address}</b></>
              )}
            </span>
          </p>
          {settings.phone && (
            <a href={`tel:${settings.phone.replace(/[^\d+]/g, "")}`} className="flex items-center gap-3 rounded-2xl bg-white p-4 text-sm font-semibold hover:bg-ember/5">
              <Phone className="h-4 w-4 shrink-0 text-ember" />
              Un souci ? Appelez le {settings.phone}
            </a>
          )}
        </div>
      )}
      <div className="mt-6 rounded-3xl bg-paper p-6">
        <h2 className="font-display text-2xl font-semibold">Récapitulatif</h2>
        <ul className="mt-3 divide-y divide-line text-sm">
          {order.lines.map((l) => (
            <li key={l.key} className="flex justify-between py-2.5">
              <span><b>{l.qty}×</b> {l.name}{l.choices.length > 0 && <span className="text-muted"> · {l.choices.map((c) => c.label).join(", ")}</span>}</span>
              <span className="tabular-nums">{money(l.unitPrice * l.qty)}</span>
            </li>
          ))}
        </ul>
        <dl className="mt-3 space-y-1 border-t border-line pt-3 text-sm">
          {order.discount > 0 && <div className="flex justify-between"><dt>Réductions</dt><dd>−{money(order.discount)}</dd></div>}
          {order.deliveryFee > 0 && <div className="flex justify-between"><dt>Livraison</dt><dd>{money(order.deliveryFee)}</dd></div>}
          <div className="flex justify-between text-base font-bold"><dt>Total à payer</dt><dd>{money(order.total)}</dd></div>
          <div className="flex justify-between text-xs text-muted"><dt>Dont TVA</dt><dd>{money(order.vat)}</dd></div>
        </dl>
      </div>
      {order.status === "completed" && <Feedback order={order} />}
      <p className="mt-6 text-sm text-muted">Cette page se met à jour toute seule. {order.dineIn ? "Paiement au comptoir en fin de repas" : order.type === "delivery" ? "Paiement à la livraison" : "Paiement au retrait"}, en espèces ou par carte.</p>
    </section>
  );
}
