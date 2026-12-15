"use client";

import Link from "next/link";
import { useState } from "react";
import { ShoppingBag, Menu as MenuIcon, X, Clock } from "lucide-react";
import { useHydrated, useStore } from "@/lib/store";
import { isOpenNow, todayHours } from "@/lib/utils";
import WatanLogo from "./WatanLogo";
import AccountButton from "./AccountButton";

export function Logo({ light = false, className = "h-[58px] w-auto" }: { light?: boolean; className?: string }) {
  return <WatanLogo className={className} color={light ? "#ffffff" : "var(--ember)"} />;
}

export default function Header() {
  const hydrated = useHydrated();
  const cart = useStore((s) => s.cart);
  const settings = useStore((s) => s.settings);
  const setCartOpen = useStore((s) => s.setCartOpen);
  const [open, setOpen] = useState(false);
  const count = hydrated ? cart.reduce((n, l) => n + l.qty, 0) : 0;
  const openNow = hydrated && isOpenNow(settings);
  const today = hydrated ? todayHours(settings) : undefined;

  const links = [
    { href: "/menu", label: "Commander", accent: true },
    { href: "/#offres", label: "Nos offres" },
    { href: "/#livraison", label: "Livraison" },
    { href: "/allergens", label: "Allergènes" },
  ];

  return (
    <header className="sticky top-0 z-40 bg-white shadow-[0_6px_24px_-18px_rgba(0,0,0,0.35)]">
      {hydrated && settings.banner && (
        <div className="bg-ember py-1.5 text-center text-[13px] font-semibold text-white">{settings.banner}</div>
      )}
      <nav className="wrap flex h-[76px] items-center justify-between gap-6" aria-label="Navigation principale">
        <Link href="/" aria-label="Watan Grill, accueil" className="transition hover:opacity-80">
          <Logo />
        </Link>
        <ul className="hidden items-center gap-7 text-[14px] font-bold uppercase tracking-wider lg:flex">
          {links.map((l) => (
            <li key={l.href}>
              <Link className={`link-draw py-1 ${l.accent ? "text-ember" : ""}`} href={l.href}>
                {l.label}
              </Link>
            </li>
          ))}
        </ul>
        <div className="flex items-center gap-3">
          <span className="hidden items-center gap-1.5 text-[13px] font-semibold text-muted xl:flex">
            <Clock className="h-4 w-4 text-ember" />
            {hydrated ? (openNow ? `Ouvert jusqu’à ${today?.close}` : today && !today.closed ? `Ouvre à ${today.open}` : "Fermé aujourd’hui") : ""}
          </span>
          <AccountButton />
          <button onClick={() => setCartOpen(true)} className="btn btn-primary btn-sm" aria-label={`Ouvrir le panier, ${count} articles`}>
            <ShoppingBag className="h-4 w-4" />
            <span className="hidden sm:inline">Panier</span>
            <span className="grid h-6 min-w-6 place-items-center rounded-full bg-white px-1.5 text-xs text-ember">{count}</span>
          </button>
          <button
            className="grid h-11 w-11 place-items-center rounded-full lg:hidden"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-label={open ? "Fermer le menu" : "Ouvrir le menu"}
          >
            {open ? <X /> : <MenuIcon />}
          </button>
        </div>
      </nav>
      {open && (
        <div className="fixed inset-x-0 bottom-0 top-[106px] z-40 bg-white lg:hidden">
          <ul className="wrap flex flex-col gap-1 pt-6">
            {links.map((l) => (
              <li key={l.href}>
                <Link onClick={() => setOpen(false)} className={`font-display block py-3 text-5xl ${l.accent ? "text-ember" : ""}`} href={l.href}>
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </header>
  );
}
