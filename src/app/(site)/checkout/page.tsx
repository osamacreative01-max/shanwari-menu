"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { CreditCard, Banknote, Lock } from "lucide-react";
import { useHydrated, useStore } from "@/lib/store";
import { cartSubtotal, cx, gbp, isOpenNow, parsePostcode, timeSlots, vatIncluded, zoneFor } from "@/lib/utils";
import { OrderTypeToggle } from "@/components/site/CartDrawer";
import type { Promo } from "@/lib/types";

const TIPS = [0, 10, 12.5, 15];
const UK_MOBILE = /^(\+44\s?7\d{3}|07\d{3})\s?\d{3}\s?\d{3}$/;

export default function Checkout() {
  const hydrated = useHydrated();
  const router = useRouter();
  const st = useStore();
  const { cart, settings: s, orderType } = st;

  const [f, setF] = useState({ name: "", phone: "", email: "", address: "", postcode: "", allergy: "" });
  const [slot, setSlot] = useState("ASAP");
  const [tipPct, setTipPct] = useState(0);
  const [promoInput, setPromoInput] = useState("");
  const [promoObj, setPromoObj] = useState<Promo | undefined>();
  const [promoMsg, setPromoMsg] = useState("");
  const [payment, setPayment] = useState<"card" | "cash">("card");
  const [terms, setTerms] = useState(false);
  const [marketing, setMarketing] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [paying, setPaying] = useState(false);
  const [submitError, setSubmitError] = useState("");

  const subtotal = cartSubtotal(cart);
  const zone = orderType === "delivery" ? zoneFor(f.postcode, s.zones) : null;
  const discount = promoObj && subtotal >= promoObj.minOrder ? Math.round((subtotal * promoObj.percent) / 100) : 0;
  const deliveryFee = orderType === "delivery" && zone ? (zone.freeOver && subtotal >= zone.freeOver ? 0 : zone.fee) : 0;
  const tip = Math.round(((subtotal - discount) * tipPct) / 100);
  const total = subtotal - discount + deliveryFee + tip;
  const vat = vatIncluded(cart, subtotal ? discount / subtotal : 0) + (deliveryFee ? Math.round(deliveryFee / 6) : 0);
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
          <h1 className="font-display text-5xl font-semibold">Your basket is empty</h1>
          <p className="mt-3 text-muted">Add a dish or two and come back here to pay.</p>
          <Link href="/menu" className="btn btn-primary mt-6">Browse the menu</Link>
        </div>
      </section>
    );

  const applyPromo = async () => {
    const res = await fetch("/api/promo", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code: promoInput }) });
    const data = await res.json().catch(() => ({}));
    const p: Promo | undefined = data.promo;
    if (!p) return setPromoMsg(data.error || "That code isn’t valid.");
    if (subtotal < p.minOrder) return setPromoMsg(`This code needs a ${gbp(p.minOrder)} minimum order.`);
    setPromoObj(p);
    setPromoMsg(`${p.percent}% off applied.`);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const err: Record<string, string> = {};
    if (f.name.trim().length < 2) err.name = "Please enter your name.";
    if (!UK_MOBILE.test(f.phone.trim())) err.phone = "Enter a UK mobile number, like 07700 900123.";
    if (!/^\S+@\S+\.\S+$/.test(f.email)) err.email = "Enter an email so we can send your receipt.";
    if (orderType === "delivery") {
      if (!parsePostcode(f.postcode)) err.postcode = "Enter a full UK postcode.";
      else if (!zone) err.postcode = "We don’t deliver to this postcode. Switch to collection?";
      else if (subtotal < zone.minOrder) err.postcode = `The minimum order for ${zone.name} is ${gbp(zone.minOrder)}.`;
      if (f.address.trim().length < 5) err.address = "Enter your house number and street.";
    }
    if (!terms) err.terms = "Please accept the terms of sale.";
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
        tipPercent: tipPct,
        slot,
        payment,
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
      <h1 className="font-display text-5xl font-semibold">Checkout</h1>
      {blocked && (
        <p role="alert" className="mt-6 rounded-2xl bg-gold/20 p-4 font-semibold">
          {s.busy ? "The kitchen is at capacity, so new orders are paused for a few minutes." : "We’re closed right now. See our opening hours below."}
        </p>
      )}
      <form onSubmit={submit} noValidate className="mt-10 grid gap-10 lg:grid-cols-[1fr_400px]">
        <div className="space-y-10">
          <fieldset>
            <legend className="font-display mb-4 text-2xl font-semibold">1. Delivery or collection</legend>
            <div className="max-w-md"><OrderTypeToggle /></div>
            {orderType === "delivery" ? (
              <div className="mt-5 grid gap-4 sm:grid-cols-[1fr_200px]">
                {field("address", "House number and street", { autoComplete: "street-address" })}
                {field("postcode", "Postcode", { autoComplete: "postal-code", className: cx("field uppercase", errors.postcode && "!border-ember") })}
                {zone && !errors.postcode && (
                  <p className="text-sm font-semibold text-leaf sm:col-span-2">
                    {zone.name}: delivery {deliveryFee ? gbp(deliveryFee) : "free"}, minimum {gbp(zone.minOrder)}
                  </p>
                )}
              </div>
            ) : (
              <p className="mt-4 text-muted">Collect from our counter in the {s.area}. We’ll text you when it’s ready.</p>
            )}
            <div className="mt-5 max-w-xs">
              <label htmlFor="slot" className="label">When?</label>
              <select id="slot" className="field" value={slot} onChange={(e) => setSlot(e.target.value)}>
                <option value="ASAP">As soon as possible</option>
                {slots.map((t) => <option key={t} value={t}>Today at {t}</option>)}
              </select>
            </div>
          </fieldset>

          <fieldset>
            <legend className="font-display mb-4 text-2xl font-semibold">2. Your details</legend>
            <div className="grid gap-4 sm:grid-cols-2">
              {field("name", "Full name", { autoComplete: "name" })}
              {field("phone", "Mobile number", { autoComplete: "tel", inputMode: "tel", placeholder: "07700 900123" })}
              <div className="sm:col-span-2">{field("email", "Email for your receipt", { type: "email", autoComplete: "email" })}</div>
            </div>
            <div className="mt-4">
              <label htmlFor="allergy" className="label">Food allergy or intolerance?</label>
              <textarea id="allergy" rows={2} className="field" placeholder="Tell us here and we’ll call you if anything needs checking." value={f.allergy} onChange={(e) => setF({ ...f, allergy: e.target.value })} />
            </div>
          </fieldset>

          <fieldset>
            <legend className="font-display mb-4 text-2xl font-semibold">3. Tip the team</legend>
            <p className="mb-3 text-sm text-muted">Optional. 100% of tips go to the kitchen and riders.</p>
            <div className="flex flex-wrap gap-2">
              {TIPS.map((t) => (
                <button type="button" key={t} onClick={() => setTipPct(t)} aria-pressed={tipPct === t}
                  className={cx("min-h-11 rounded-full border-[1.5px] px-5 font-bold", tipPct === t ? "border-ember bg-ember text-white" : "border-line bg-white")}>
                  {t === 0 ? "No tip" : `${t}%`}
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend className="font-display mb-4 text-2xl font-semibold">4. Payment</legend>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className={cx("flex min-h-14 cursor-pointer items-center gap-3 rounded-xl border-[1.5px] px-4", payment === "card" ? "border-ember bg-ember/5" : "border-line bg-white")}>
                <input type="radio" name="pay" checked={payment === "card"} onChange={() => setPayment("card")} className="accent-[var(--ember)]" />
                <CreditCard className="h-5 w-5" /> Card, Apple Pay or Google Pay
              </label>
              {s.acceptCash && (
                <label className={cx("flex min-h-14 cursor-pointer items-center gap-3 rounded-xl border-[1.5px] px-4", payment === "cash" ? "border-ember bg-ember/5" : "border-line bg-white")}>
                  <input type="radio" name="pay" checked={payment === "cash"} onChange={() => setPayment("cash")} className="accent-[var(--ember)]" />
                  <Banknote className="h-5 w-5" /> Cash on {orderType}
                </label>
              )}
            </div>
            {payment === "card" && (
              <p className="mt-3 flex items-center gap-2 text-sm text-muted">
                <Lock className="h-4 w-4" /> Sample site: no card is charged. The live site takes payment securely through Stripe.
              </p>
            )}
            <div className="mt-6 space-y-3">
              <label className="flex items-start gap-3 text-sm">
                <input id="terms" type="checkbox" checked={terms} onChange={(e) => setTerms(e.target.checked)} className="mt-0.5 h-5 w-5 accent-[var(--ember)]" aria-describedby={errors.terms ? "terms-err" : undefined} />
                <span>I accept the <Link href="/legal#terms" className="underline">terms of sale</Link> and have read the <Link href="/legal#privacy" className="underline">privacy policy</Link>.</span>
              </label>
              {errors.terms && <p id="terms-err" className="text-sm font-semibold text-ember-dark">{errors.terms}</p>}
              <label className="flex items-start gap-3 text-sm">
                <input type="checkbox" checked={marketing} onChange={(e) => setMarketing(e.target.checked)} className="mt-0.5 h-5 w-5 accent-[var(--ember)]" />
                <span>Send me offers by email. You can unsubscribe at any time.</span>
              </label>
            </div>
          </fieldset>
        </div>

        <aside className="h-fit rounded-3xl bg-paper p-6 lg:sticky lg:top-32">
          <h2 className="font-display text-2xl font-semibold">Your order</h2>
          <ul className="mt-4 divide-y divide-line text-sm">
            {cart.map((l) => (
              <li key={l.key} className="flex justify-between gap-3 py-3">
                <span>
                  <b>{l.qty}×</b> {l.name}
                  {l.choices.length > 0 && <span className="block text-muted">{l.choices.map((c) => c.label).join(", ")}</span>}
                </span>
                <span className="tabular-nums">{gbp(l.unitPrice * l.qty)}</span>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex gap-2">
            <label htmlFor="promo" className="sr-only">Promo code</label>
            <input id="promo" className="field !min-h-11 uppercase" placeholder="Promo code" value={promoInput} onChange={(e) => setPromoInput(e.target.value)} />
            <button type="button" onClick={applyPromo} className="btn btn-ghost btn-sm !min-h-11">Apply</button>
          </div>
          {promoMsg && <p className="mt-2 text-sm font-semibold" role="status">{promoMsg}</p>}
          <dl className="mt-5 space-y-2 border-t border-line pt-4 text-sm">
            <div className="flex justify-between"><dt>Subtotal</dt><dd className="tabular-nums">{gbp(subtotal)}</dd></div>
            {discount > 0 && <div className="flex justify-between text-leaf"><dt>Discount ({promoObj?.code})</dt><dd className="tabular-nums">−{gbp(discount)}</dd></div>}
            {orderType === "delivery" && <div className="flex justify-between"><dt>Delivery</dt><dd className="tabular-nums">{zone ? (deliveryFee ? gbp(deliveryFee) : "Free") : "Enter postcode"}</dd></div>}
            {tip > 0 && <div className="flex justify-between"><dt>Tip</dt><dd className="tabular-nums">{gbp(tip)}</dd></div>}
            <div className="flex justify-between border-t border-line pt-3 text-lg font-bold"><dt>Total</dt><dd className="tabular-nums">{gbp(total)}</dd></div>
            <div className="flex justify-between text-xs text-muted"><dt>Includes VAT</dt><dd className="tabular-nums">{gbp(vat)}</dd></div>
          </dl>
          <button className="btn btn-primary mt-6 w-full" disabled={blocked || paying}>
            {paying ? "Placing order…" : `Pay ${gbp(total)} and place order`}
          </button>
          {submitError && <p role="alert" className="mt-3 rounded-xl bg-ember/10 p-3 text-sm font-semibold text-ember-dark">{submitError}</p>}
        </aside>
      </form>
    </section>
  );
}
