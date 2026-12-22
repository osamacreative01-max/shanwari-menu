"use client";

import Link from "next/link";
import { useEffect } from "react";
import { X, Minus, Plus, ShoppingBag } from "lucide-react";
import { useHydrated, useStore } from "@/lib/store";
import { cartSubtotal, money, pizzaDeal } from "@/lib/utils";
import { useDialog } from "./ItemDialog";
import Photo from "./Photo";
import type { MenuItem } from "@/lib/types";
import Rolling from "@/components/site/Rolling";

/**
 * "Une boisson ? Un dessert ?": up to four drinks or desserts the cart doesn't
 * have yet. Dishes without options go straight in; others open their card.
 */
function Upsell() {
  const cart = useStore((s) => s.cart);
  const menu = useStore((s) => s.menu);
  const categories = useStore((s) => s.categories);
  const addToCart = useStore((s) => s.addToCart);
  const openDish = useDialog((s) => s.open);
  const setOpen = useStore((s) => s.setCartOpen);

  const groups = categories.filter((c) => /boisson|dessert|drink/i.test(c.name)).map((c) => c.id);
  const missingGroups = groups.filter((g) => !cart.some((l) => l.group === g));
  const picks = missingGroups
    .flatMap((g) =>
      menu
        .filter((m) => m.categoryId === g && m.available && !m.ageRestricted)
        .sort((a, b) => Number(b.featured) - Number(a.featured) || Number(!!b.image) - Number(!!a.image))
        .slice(0, 2),
    )
    .slice(0, 4);
  if (!cart.length || !picks.length) return null;

  const add = (m: MenuItem) => {
    if (m.options.length) {
      setOpen(false);
      openDish(m.id);
      return;
    }
    addToCart({ itemId: m.id, name: m.name, unitPrice: m.price, qty: 1, vatRate: m.vatRate, group: m.categoryId, choices: [] });
  };

  return (
    <section aria-label="Suggestions" className="border-t border-line px-5 py-4">
      <h3 className="text-sm font-bold">Une boisson ou un dessert avec ça ?</h3>
      <ul className="no-scrollbar -mx-5 mt-3 flex gap-3 overflow-x-auto px-5">
        {picks.map((m) => (
          <li key={m.id} className="w-32 shrink-0 overflow-hidden rounded-2xl bg-white shadow-sm">
            <div className="relative h-20">
              <Photo src={m.image} alt={m.name} category={m.categoryId} sizes="128px" />
            </div>
            <div className="p-2">
              <p className="line-clamp-2 text-xs font-bold leading-tight">{m.name}</p>
              <button onClick={() => add(m)} className="mt-1.5 flex w-full items-center justify-between rounded-full bg-ink/5 px-2.5 py-1 text-xs font-bold hover:bg-ember hover:text-white" aria-label={`Ajouter ${m.name}, ${money(m.price)}`}>
                {money(m.price)} <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function OrderTypeToggle() {
  const type = useStore((s) => s.orderType);
  const set = useStore((s) => s.setOrderType);
  const s = useStore((st) => st.settings);
  const table = useStore((st) => st.table);
  if (table)
    return (
      <p className="rounded-2xl bg-leaf/10 px-4 py-3 text-sm font-bold text-leaf">
        Sur place · Table {table}
        <span className="block text-xs font-semibold text-muted">Servi à votre table. Paiement au comptoir.</span>
      </p>
    );
  return (
    <div className="grid grid-cols-2 rounded-full bg-ink/5 p-1" role="radiogroup" aria-label="Mode de commande">
      {(["delivery", "collection"] as const).map((t) => {
        const enabled = t === "delivery" ? s.acceptDelivery : s.acceptCollection;
        return (
          <button
            key={t}
            role="radio"
            aria-checked={type === t}
            disabled={!enabled}
            onClick={() => set(t)}
            className={`min-h-11 rounded-full text-sm font-bold capitalize transition ${type === t ? "bg-white shadow" : "text-muted"} disabled:opacity-40`}
          >
            {t === "delivery" ? "Livraison" : "À emporter"}
            <span className="block text-[11px] font-semibold text-muted">
              {t === "delivery" ? `~${s.deliveryMinutes} min` : `~${s.prepMinutes} min`}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export default function CartDrawer() {
  const hydrated = useHydrated();
  const open = useStore((s) => s.cartOpen);
  const setOpen = useStore((s) => s.setCartOpen);
  const cart = useStore((s) => s.cart);
  const setQty = useStore((s) => s.setQty);
  const type = useStore((s) => s.orderType);
  const dealsOn = useStore((s) => s.settings.pizzaDeals && !s.table);
  const subtotal = cartSubtotal(cart);
  const deal = pizzaDeal(cart, type, dealsOn);
  // Nudge towards the next flyer deal: one more pizza is free, or half price.
  const pizzas = cart.filter((l) => l.group?.startsWith("pizza")).reduce((n, l) => n + l.qty, 0);
  const dealTip = !dealsOn || !pizzas
    ? ""
    : type === "collection"
      ? pizzas % 2 === 1 ? "Ajoutez une pizza : la moins chère des deux est offerte." : ""
      : pizzas % 3 === 1 ? "Ajoutez une 2ème pizza : −50 % sur l’une des deux." : pizzas % 3 === 2 ? "Ajoutez une 3ème pizza : la moins chère est offerte." : "";

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, setOpen]);

  if (!hydrated || !open) return null;
  return (
    <div className="fixed inset-0 z-50 bg-black/50" onClick={() => setOpen(false)}>
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Votre panier"
        onClick={(e) => e.stopPropagation()}
        className="absolute inset-y-0 right-0 flex w-full max-w-md flex-col bg-paper shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-line p-5">
          <h2 className="font-display text-2xl font-semibold">Votre panier</h2>
          <button onClick={() => setOpen(false)} aria-label="Fermer le panier" className="grid h-11 w-11 place-items-center rounded-full hover:bg-ink/5">
            <X />
          </button>
        </div>
        <div className="p-5 pb-0">
          <OrderTypeToggle />
        </div>
        {cart.length === 0 ? (
          <div className="grid flex-1 place-items-center p-8 text-center">
            <div>
              <ShoppingBag className="mx-auto h-10 w-10 text-muted" />
              <p className="mt-3 font-semibold">Votre panier est vide</p>
              <Link href="/menu" onClick={() => setOpen(false)} className="btn btn-primary mt-5">
                Voir la carte
              </Link>
            </div>
          </div>
        ) : (
          <>
            <ul className="flex-1 divide-y divide-line overflow-y-auto px-5">
              {cart.map((l) => (
                <li key={l.key} className="flex gap-3 py-4">
                  <div className="flex-1">
                    <p className="font-bold">{l.name}</p>
                    {l.choices.length > 0 && <p className="text-sm text-muted">{l.choices.map((c) => c.label).join(", ")}</p>}
                    {l.note && <p className="text-sm italic text-muted">“{l.note}”</p>}
                    <div className="mt-2 flex w-fit items-center rounded-full border border-line">
                      <button className="grid h-11 w-11 place-items-center" onClick={() => setQty(l.key, l.qty - 1)} aria-label={`Retirer un ${l.name}`}>
                        <Minus className="h-4 w-4" />
                      </button>
                      <span className="w-5 text-center text-sm font-bold">{l.qty}</span>
                      <button className="grid h-11 w-11 place-items-center" onClick={() => setQty(l.key, l.qty + 1)} aria-label={`Ajouter un ${l.name}`}>
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                  <p className="font-bold tabular-nums">{money(l.unitPrice * l.qty)}</p>
                </li>
              ))}
            </ul>
            <Upsell />
            {dealTip && (
              <p className="mx-5 mb-3 rounded-2xl bg-leaf/10 px-4 py-3 text-sm font-semibold text-leaf">🍕 {dealTip}</p>
            )}
            <div className="border-t border-line p-5">
              <div className="flex justify-between text-lg font-bold">
                <span>Sous-total</span>
                <Rolling cents={subtotal} />
              </div>
              {deal.discount > 0 && (
                <div className="mt-1 flex justify-between font-semibold text-leaf">
                  <span>{deal.label}</span>
                  <span>−<Rolling cents={deal.discount} /></span>
                </div>
              )}
              <p className="mt-1 text-xs text-muted">{type === "delivery" ? "Prix TTC. Livraison calculée selon votre code postal." : dealsOn ? "Prix TTC. À retirer au restaurant." : "Prix TTC."}</p>
              <Link href="/checkout" onClick={() => setOpen(false)} className="btn btn-primary mt-4 w-full">
                Commander
              </Link>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
