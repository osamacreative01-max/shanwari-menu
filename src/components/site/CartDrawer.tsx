"use client";

import Link from "next/link";
import { useEffect } from "react";
import { X, Minus, Plus, ShoppingBag } from "lucide-react";
import { useHydrated, useStore } from "@/lib/store";
import { cartSubtotal, money, pizzaDeal } from "@/lib/utils";

export function OrderTypeToggle() {
  const type = useStore((s) => s.orderType);
  const set = useStore((s) => s.setOrderType);
  const s = useStore((st) => st.settings);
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
  const dealsOn = useStore((s) => s.settings.pizzaDeals);
  const subtotal = cartSubtotal(cart);
  const deal = pizzaDeal(cart, type, dealsOn);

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
            <div className="border-t border-line p-5">
              <div className="flex justify-between text-lg font-bold">
                <span>Sous-total</span>
                <span className="tabular-nums">{money(subtotal)}</span>
              </div>
              {deal.discount > 0 && (
                <div className="mt-1 flex justify-between font-semibold text-leaf">
                  <span>{deal.label}</span>
                  <span className="tabular-nums">−{money(deal.discount)}</span>
                </div>
              )}
              <p className="mt-1 text-xs text-muted">{type === "delivery" ? "Prix TTC. Livraison calculée selon votre code postal." : "Prix TTC. À retirer au restaurant."}</p>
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
