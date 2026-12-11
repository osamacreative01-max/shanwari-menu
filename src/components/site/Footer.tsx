"use client";

import Link from "next/link";
import { MapPin, Mail, Phone } from "lucide-react";
import { useHydrated, useStore } from "@/lib/store";
import { Logo } from "./Header";

export default function Footer() {
  const s = useStore((st) => st.settings);
  const hydrated = useHydrated();
  return (
    <footer>
      <div className="bg-paper">
        <div className="wrap grid gap-10 py-16 md:grid-cols-[1.2fr_1fr_1fr]">
          <div>
            <h2 className="font-display text-3xl">Horaires</h2>
            <ul className="mt-4 space-y-1.5 text-sm">
              {s.hours.map((h) => (
                <li key={h.day} className="flex max-w-xs justify-between gap-4">
                  <span>{h.day}</span>
                  <span className="tabular-nums text-muted">{h.closed ? "Fermé" : `${h.open} – ${h.close}`}</span>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="font-display text-3xl">Nous trouver</h2>
            <p className="mt-4 flex items-start gap-2 text-sm"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-ember" /> {s.address || s.area}</p>
            {s.phone && <p className="mt-2 flex items-start gap-2 text-sm"><Phone className="mt-0.5 h-4 w-4 shrink-0 text-ember" /> <a className="link-draw" href={`tel:${s.phone.replace(/\s/g, "")}`}>{s.phone}</a></p>}
            {s.email && <p className="mt-2 flex items-start gap-2 text-sm"><Mail className="mt-0.5 h-4 w-4 shrink-0 text-ember" /> {s.email}</p>}
            <ul className="mt-6 space-y-2 text-sm font-semibold">
              <li><Link className="link-draw" href="/menu">Commander en ligne</Link></li>
              <li><Link className="link-draw" href="/order">Suivre ma commande</Link></li>
              <li><Link className="link-draw" href="/allergens">Allergènes</Link></li>
            </ul>
          </div>
          <div className="flex flex-col items-start md:items-center">
            <div className="md:mt-2"><Logo className="h-24 w-auto" /></div>
            <ul className="mt-8 space-y-2 text-sm md:text-center">
              <li><Link className="link-draw" href="/legal#privacy">Politique de confidentialité</Link></li>
              <li><Link className="link-draw" href="/legal#terms">Conditions générales de vente</Link></li>
              <li><Link className="link-draw" href="/admin">Espace restaurant</Link></li>
            </ul>
          </div>
        </div>
      </div>
      <div className="bg-ember text-white">
        <p className="wrap flex flex-wrap justify-between gap-2 py-4 text-xs font-medium">
          <span>© {hydrated ? new Date().getFullYear() : ""} {s.name} · Tous droits réservés</span>
          <span>Livraison gratuite à Amiens · 7j/7</span>
        </p>
      </div>
    </footer>
  );
}
