"use client";

import Link from "next/link";
import { MapPin, Mail } from "lucide-react";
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
            <h2 className="font-display text-3xl">Opening hours</h2>
            <ul className="mt-4 space-y-1.5 text-sm">
              {s.hours.map((h) => (
                <li key={h.day} className="flex max-w-xs justify-between gap-4">
                  <span>{h.day}</span>
                  <span className="tabular-nums text-muted">{h.closed ? "Closed" : `${h.open} – ${h.close}`}</span>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="font-display text-3xl">Find us</h2>
            <p className="mt-4 flex items-start gap-2 text-sm"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-ember" /> {s.area}</p>
            <p className="mt-2 flex items-start gap-2 text-sm"><Mail className="mt-0.5 h-4 w-4 shrink-0 text-ember" /> {s.email}</p>
            <ul className="mt-6 space-y-2 text-sm font-semibold">
              <li><Link className="link-draw" href="/menu">Order online</Link></li>
              <li><Link className="link-draw" href="/order">Track your order</Link></li>
              <li><Link className="link-draw" href="/allergens">Allergens and dietary</Link></li>
            </ul>
          </div>
          <div className="flex flex-col items-start md:items-center">
            <div className="scale-125 md:mt-4"><Logo /></div>
            <ul className="mt-8 space-y-2 text-sm md:text-center">
              <li><Link className="link-draw" href="/legal#privacy">Privacy policy</Link></li>
              <li><Link className="link-draw" href="/legal#terms">Terms of sale</Link></li>
              <li><Link className="link-draw" href="/admin">Restaurant login</Link></li>
            </ul>
          </div>
        </div>
      </div>
      <div className="bg-ember text-white">
        <p className="wrap flex flex-wrap justify-between gap-2 py-4 text-xs font-medium">
          <span>© {hydrated ? new Date().getFullYear() : ""} {s.name} · Sample site: company details go here once supplied.</span>
          <span>Photos: Unsplash</span>
        </p>
      </div>
    </footer>
  );
}
