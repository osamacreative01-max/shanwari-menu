"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { useUser } from "@clerk/nextjs";
import { Banknote, Tag } from "lucide-react";
import { clerkEnabled } from "@/lib/clerk";
import { useHydrated, useStore } from "@/lib/store";
import { cartSubtotal, cx, isPhone, money, isOpenNow, parsePostcode, pizzaDeal, timeSlots, vatIncluded, zoneFor } from "@/lib/utils";
import { OrderTypeToggle } from "@/components/site/CartDrawer";
import type { Promo } from "@/lib/types";
import Rolling from "@/components/site/Rolling";

/** Fills name, email and phone from the signed-in customer's account. */
function AccountPrefill({ onUser }: { onUser: (v: { name: string; email: string; phone: string }) => void }) {
  const { user } = useUser();
  useEffect(() => {
    if (!user) return;
    onUser({
      name: user.fullName ?? "",
      email: user.primaryEmailAddress?.emailAddress ?? "",
      phone: user.primaryPhoneNumber?.phoneNumber ?? "",
    });
  }, [user, onUser]);
  return null;
}

export default function Checkout() {
  const hydrated = useHydrated();
  const router = useRouter();
  const st = useStore();
  const { cart, settings: s, orderType, table } = st;

  const [f, setF] = useState({ name: "", phone: "", email: "", address: "", postcode: "", allergy: "" });
  const [slot, setSlot] = useState("ASAP");
  // Only fills fields the customer hasn't typed in yet.
  const [prefill] = useState(
    () => (v: { name: string; email: string; phone: string }) =>
      setF((p) => ({ ...p, name: p.name || v.name, email: p.email || v.email, phone: p.phone || v.phone })),
  );
  const [promoInput, setPromoInput] = useState("");
  const [promoObj, setPromoObj] = useState<Promo | undefined>();
  const [promoMsg, setPromoMsg] = useState("");
  const [terms, setTerms] = useState(false);
  const [marketing, setMarketing] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [paying, setPaying] = useState(false);
  const [submitError, setSubmitError] = useState("");

  const subtotal = cartSubtotal(cart);
  const zone = orderType === "delivery" ? zoneFor(f.postcode, s.zones) : null;
  const deal = pizzaDeal(cart, orderType, s.pizzaDeals && !table);
  const afterDeal = subtotal - deal.discount;
  const promoOff = promoObj && afterDeal >= promoObj.minOrder ? Math.round((afterDeal * promoObj.percent) / 100) : 0;
  const discount = deal.discount + promoOff;
  const deliveryFee = orderType === "delivery" && zone ? (zone.freeOver && subtotal >= zone.freeOver ? 0 : zone.fee) : 0;
  const total = subtotal - discount + deliveryFee;
  const vat = vatIncluded(cart, subtotal ? discount / subtotal : 0) + (deliveryFee ? Math.round(deliveryFee / 11) : 0);
  const slots = useMemo(
    () => (hydrated ? timeSlots(s, orderType === "delivery" ? s.deliveryMinutes : s.prepMinutes) : []),
    [hydrated, s, orderType],
  );

  if (!hydrated) return <div className="min-h-[70vh]" />;

  const open = s.demoAlwaysOpen || isOpenNow(s);
  const blocked = s.busy || !open;

  if (cart.length === 0)
    return (
      <section className="wrap grid min-h-[70vh] place-items-center text-center">
        <div>
          <h1 className="font-display text-5xl font-semibold">Votre panier est vide</h1>
          <p className="mt-3 text-muted">Ajoutez un plat ou deux, puis revenez ici pour commander.</p>
          <Link href="/menu" className="btn btn-primary mt-6">Voir la carte</Link>
        </div>
      </section>
    );

  const applyPromo = async () => {
    const res = await fetch("/api/promo", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code: promoInput }) });
    const data = await res.json().catch(() => ({}));
    const p: Promo | undefined = data.promo;
    if (!p) return setPromoMsg(data.error || "Ce code n’est pas valide.");
    if (afterDeal < p.minOrder) return setPromoMsg(`Ce code demande un minimum de ${money(p.minOrder)}.`);
    setPromoObj(p);
    setPromoMsg(`${p.percent} % de réduction appliqués.`);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const err: Record<string, string> = {};
    if (f.name.trim().length < 2) err.name = "Indiquez votre nom.";
    if ((!table || f.phone.trim()) && !isPhone(f.phone)) err.phone = "Indiquez un numéro de téléphone valide (France ou autre pays, ex. 06 12 34 56 78 ou +44 7700 900123).";
    if (f.email.trim() && !/^\S+@\S+\.\S+$/.test(f.email)) err.email = "Cette adresse e-mail n’est pas valide.";
    if (orderType === "delivery") {
      if (!parsePostcode(f.postcode)) err.postcode = "Indiquez un code postal à 5 chiffres.";
      else if (!zone) err.postcode = "Nous ne livrons pas ce code postal. Passer à emporter ?";
      else if (subtotal - deal.discount < zone.minOrder) err.postcode = `Le minimum de commande pour ${zone.name} est de ${money(zone.minOrder)}.`;
      if (f.address.trim().length < 5) err.address = "Indiquez votre numéro et votre rue.";
    }
    if (!terms) err.terms = "Merci d’accepter les conditions générales de vente.";
    setErrors(err);
    if (Object.keys(err).length) {
      document.getElementById(Object.keys(err)[0])?.focus();
      return;
    }
    setPaying(true);
    setSubmitError("");
    try {
      // Production: confirm a Stripe payment (Apple Pay / Google Pay / card with 3-D Secure) before this.
      // The server works the prices out again from the live menu.
      await st.placeOrder({
        type: orderType,
        lines: cart,
        promo: discount ? promoObj?.code : undefined,
        tipPercent: 0,
        slot: table ? "ASAP" : slot,
        dineIn: table ? true : undefined,
        table: table ?? undefined,
        payment: "cash",
        marketingOptIn: marketing,
        allergyNote: f.allergy.trim() || undefined,
        customer: {
          name: f.name.trim(),
          phone: f.phone.trim(),
          email: f.email.trim(),
          address: orderType === "delivery" ? f.address.trim() : undefined,
          postcode: orderType === "delivery" ? f.postcode : undefined,
        },
      });
      router.push("/order");
    } catch (e) {
      setSubmitError((e as Error).message);
      setPaying(false);
    }
  };

  const field = (id: keyof typeof f, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div>
      <label htmlFor={id} className="label">{label}</label>
      <input
        id={id}
        className={cx("field", errors[id] && "!border-ember")}
        value={f[id]}
        onChange={(e) => setF({ ...f, [id]: e.target.value })}
        aria-invalid={!!errors[id]}
        aria-describedby={errors[id] ? `${id}-err` : undefined}
        {...props}
      />
      {errors[id] && <p id={`${id}-err`} className="mt-1.5 text-sm font-semibold text-ember-dark">{errors[id]}</p>}
    </div>
  );

  return (
    <section className="wrap py-14">
      {clerkEnabled && <AccountPrefill onUser={prefill} />}
      <h1 className="font-display text-5xl font-semibold">Finaliser la commande</h1>
      {blocked && (
        <p role="alert" className="mt-6 rounded-2xl bg-gold/20 p-4 font-semibold">
          {s.busy ? "La cuisine est en plein rush : les commandes sont en pause quelques minutes." : "Nous sommes fermés pour le moment. Consultez nos horaires en bas de page."}
        </p>
      )}
      <form onSubmit={submit} noValidate className="mt-10 grid gap-10 lg:grid-cols-[1fr_400px]">
        <div className="space-y-10">
          <fieldset>
            <legend className="font-display mb-4 text-2xl font-semibold">{table ? `1. Sur place · Table ${table}` : "1. Livraison ou à emporter"}</legend>
            <div className="max-w-md"><OrderTypeToggle /></div>
            {table ? (
              <p className="mt-4 text-muted">Votre commande part en cuisine et vous est servie à la table {table}.</p>
            ) : orderType === "delivery" ? (
              <div className="mt-5 grid gap-4 sm:grid-cols-[1fr_200px]">
                {field("address", "Adresse (numéro et rue)", { autoComplete: "street-address" })}
                {field("postcode", "Code postal", { autoComplete: "postal-code", inputMode: "numeric", maxLength: 5 })}
                {zone && !errors.postcode && (
                  <p className="text-sm font-semibold text-leaf sm:col-span-2">
                    {zone.name} : livraison {deliveryFee ? money(deliveryFee) : "gratuite"}{zone.minOrder ? `, minimum ${money(zone.minOrder)}` : ""}
                  </p>
                )}
              </div>
            ) : (
              <p className="mt-4 text-muted">À retirer au restaurant, {s.address || s.area}.</p>
            )}
            <div className={cx("mt-5 max-w-xs", table && "hidden")}>
              <label htmlFor="slot" className="label">Quand ?</label>
              <select id="slot" className="field" value={slot} onChange={(e) => setSlot(e.target.value)}>
                <option value="ASAP">Dès que possible</option>
                {slots.map((t) => <option key={t} value={t}>Aujourd’hui à {t}</option>)}
              </select>
            </div>
          </fieldset>

          <fieldset>
            <legend className="font-display mb-4 text-2xl font-semibold">2. Vos coordonnées</legend>
            <div className="grid gap-4 sm:grid-cols-2">
              {field("name", "Nom et prénom", { autoComplete: "name" })}
              {field("phone", table ? "Téléphone (facultatif)" : "Téléphone", { autoComplete: "tel", inputMode: "tel", placeholder: "06 12 34 56 78 ou +33 6 12 34 56 78" })}
              <div className="sm:col-span-2">{field("email", "E-mail (facultatif)", { type: "email", autoComplete: "email" })}</div>
            </div>
            <div className="mt-4">
              <label htmlFor="allergy" className="label">Allergie ou intolérance ?</label>
              <textarea id="allergy" rows={2} className="field" placeholder="Dites-le nous ici, nous vous appellerons si besoin." value={f.allergy} onChange={(e) => setF({ ...f, allergy: e.target.value })} />
            </div>
          </fieldset>

          <fieldset>
            <legend className="font-display mb-4 text-2xl font-semibold">3. Paiement</legend>
            <div className="flex items-start gap-3 rounded-xl border-[1.5px] border-ember bg-ember/5 p-4">
              <Banknote className="mt-0.5 h-5 w-5 shrink-0 text-ember" />
              <div>
                <p className="font-bold">{table ? "Paiement au comptoir" : orderType === "delivery" ? "Paiement à la livraison" : "Paiement au retrait"}</p>
                <p className="text-sm text-muted">{table ? "En espèces ou par carte bancaire, en fin de repas." : "En espèces ou par carte bancaire, directement au livreur ou au comptoir."}</p>
              </div>
            </div>
            <div className="mt-6 space-y-3">
              <label className="flex items-start gap-3 text-sm">
                <input id="terms" type="checkbox" checked={terms} onChange={(e) => setTerms(e.target.checked)} className="mt-0.5 h-5 w-5 accent-[var(--ember)]" aria-describedby={errors.terms ? "terms-err" : undefined} />
                <span>J’accepte les <Link href="/legal#terms" className="underline">conditions générales de vente</Link> et j’ai lu la <Link href="/legal#privacy" className="underline">politique de confidentialité</Link>.</span>
              </label>
              {errors.terms && <p id="terms-err" className="text-sm font-semibold text-ember-dark">{errors.terms}</p>}
              <label className="flex items-start gap-3 text-sm">
                <input type="checkbox" checked={marketing} onChange={(e) => setMarketing(e.target.checked)} className="mt-0.5 h-5 w-5 accent-[var(--ember)]" />
                <span>Je souhaite recevoir les offres par e-mail. Désinscription possible à tout moment.</span>
              </label>
            </div>
          </fieldset>
        </div>

        <aside className="h-fit rounded-3xl bg-paper p-6 lg:sticky lg:top-32">
          <h2 className="font-display text-2xl font-semibold">Votre commande</h2>
          <ul className="mt-4 divide-y divide-line text-sm">
            {cart.map((l) => (
              <li key={l.key} className="flex justify-between gap-3 py-3">
                <span>
                  <b>{l.qty}×</b> {l.name}
                  {l.choices.length > 0 && <span className="block text-muted">{l.choices.map((c) => c.label).join(", ")}</span>}
                </span>
                <span className="tabular-nums">{money(l.unitPrice * l.qty)}</span>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex gap-2">
            <label htmlFor="promo" className="sr-only">Code promo</label>
            <input id="promo" className="field !min-h-11 uppercase" placeholder="Code promo" value={promoInput} onChange={(e) => setPromoInput(e.target.value)} />
            <button type="button" onClick={applyPromo} className="btn btn-ghost btn-sm !min-h-11">Appliquer</button>
          </div>
          {promoMsg && <p className="mt-2 text-sm font-semibold" role="status">{promoMsg}</p>}
          <dl className="mt-5 space-y-2 border-t border-line pt-4 text-sm">
            <div className="flex justify-between"><dt>Sous-total</dt><dd className="tabular-nums">{money(subtotal)}</dd></div>
            {deal.discount > 0 && <div className="flex justify-between text-leaf"><dt className="flex items-center gap-1.5"><Tag className="h-3.5 w-3.5" />{deal.label}</dt><dd className="tabular-nums">−{money(deal.discount)}</dd></div>}
            {promoOff > 0 && <div className="flex justify-between text-leaf"><dt>Code {promoObj?.code}</dt><dd className="tabular-nums">−{money(promoOff)}</dd></div>}
            {orderType === "delivery" && <div className="flex justify-between"><dt>Livraison</dt><dd className="tabular-nums">{zone ? (deliveryFee ? money(deliveryFee) : "Gratuite") : "Code postal ?"}</dd></div>}
            <div className="flex justify-between border-t border-line pt-3 text-lg font-bold"><dt>Total</dt><dd><Rolling cents={total} /></dd></div>
            <div className="flex justify-between text-xs text-muted"><dt>Dont TVA</dt><dd className="tabular-nums">{money(vat)}</dd></div>
          </dl>
          <button className="btn btn-primary mt-6 w-full" disabled={blocked || paying}>
            {paying ? "Envoi…" : `Commander · ${money(total)}`}
          </button>
          {submitError && <p role="alert" className="mt-3 rounded-xl bg-ember/10 p-3 text-sm font-semibold text-ember-dark">{submitError}</p>}
        </aside>
      </form>
    </section>
  );
}
