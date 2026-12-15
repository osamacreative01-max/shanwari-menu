"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Show, SignInButton, useUser } from "@clerk/nextjs";
import { Receipt } from "lucide-react";
import { clerkEnabled } from "@/lib/clerk";
import { money } from "@/lib/utils";
import type { OrderStatus, OrderType } from "@/lib/types";

type MyOrder = {
  id: string;
  number: number;
  createdAt: number;
  status: OrderStatus;
  type: OrderType;
  total: number;
  lines: { name: string; qty: number }[];
  feedback?: { rating: number };
};

const STATUS: Record<OrderStatus, string> = {
  new: "Envoyée",
  accepted: "Acceptée",
  preparing: "En préparation",
  out: "En livraison",
  ready: "Prête à retirer",
  completed: "Terminée",
  rejected: "Refusée",
};

function Orders() {
  const { user } = useUser();
  const [orders, setOrders] = useState<MyOrder[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/my-orders", { cache: "no-store" })
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) throw new Error(d.error || "Impossible de charger vos commandes.");
        setOrders(d.orders);
      })
      .catch((e) => setError((e as Error).message));
  }, []);

  return (
    <>
      <p className="mt-3 text-muted">Bonjour {user?.firstName || ""}, voici vos commandes passées en étant connecté.</p>
      {error && <p role="alert" className="mt-8 rounded-2xl bg-red-50 p-4 font-semibold text-ember-dark">{error}</p>}
      {!orders && !error && <p className="mt-8 text-muted">Chargement…</p>}
      {orders?.length === 0 && (
        <div className="mt-8 rounded-3xl bg-white p-8 text-center">
          <p className="font-semibold">Aucune commande pour le moment.</p>
          <Link href="/menu" className="btn btn-primary mt-5">Voir la carte</Link>
        </div>
      )}
      <ul className="mt-8 space-y-3">
        {orders?.map((o) => (
          <li key={o.id} className="rounded-3xl bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-display text-2xl">Commande n° {o.number}</p>
              <span className={`rounded-full px-3 py-1 text-xs font-bold ${o.status === "rejected" ? "bg-red-100 text-ember-dark" : o.status === "completed" ? "bg-green-100 text-green-800" : "bg-amber-100 text-amber-900"}`}>
                {STATUS[o.status]}
              </span>
            </div>
            <p className="mt-1 text-sm text-muted">
              {new Date(o.createdAt).toLocaleString("fr-FR", { dateStyle: "medium", timeStyle: "short" })} · {o.type === "delivery" ? "Livraison" : "À emporter"}
            </p>
            <p className="mt-3 text-sm">{o.lines.map((l) => `${l.qty} × ${l.name}`).join(", ")}</p>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <p className="font-bold">{money(o.total)}</p>
              {o.feedback ? (
                <span className="text-sm font-semibold text-ember" aria-label={`Votre note : ${o.feedback.rating} sur 5`}>
                  {"★".repeat(o.feedback.rating)}
                  <span className="text-line">{"★".repeat(5 - o.feedback.rating)}</span>
                </span>
              ) : (
                <Link href={`/order?id=${o.id}`} className="btn btn-ghost btn-sm">
                  {o.status === "completed" ? "Donner mon avis" : o.status === "rejected" ? "Voir le détail" : "Suivre la commande"}
                </Link>
              )}
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}

export default function AccountPage() {
  return (
    <div className="wrap max-w-3xl py-14">
      <h1 className="font-display flex items-center gap-3 text-5xl">
        <Receipt className="h-9 w-9 text-ember" /> Mes commandes
      </h1>
      {!clerkEnabled ? (
        <p className="mt-6 text-muted">Les comptes clients ne sont pas encore activés.</p>
      ) : (
        <>
          <Show when="signed-out">
            <div className="mt-8 rounded-3xl bg-white p-8 text-center">
              <p className="font-semibold">Connectez-vous pour retrouver vos commandes.</p>
              <SignInButton mode="modal">
                <button className="btn btn-primary mt-5">Se connecter</button>
              </SignInButton>
            </div>
          </Show>
          <Show when="signed-in">
            <Orders />
          </Show>
        </>
      )}
    </div>
  );
}
