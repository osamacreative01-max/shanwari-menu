"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import { ClipboardList, UtensilsCrossed, Settings, Type, Tag, BarChart3, ExternalLink, LogOut } from "lucide-react";
import { Logo } from "@/components/site/Header";
import { useHydrated, useStore } from "@/lib/store";
import { cx } from "@/lib/utils";

const NAV = [
  { href: "/admin", label: "Live orders", icon: ClipboardList },
  { href: "/admin/menu", label: "Menu", icon: UtensilsCrossed },
  { href: "/admin/settings", label: "Hours and delivery", icon: Settings },
  { href: "/admin/content", label: "Website text", icon: Type },
  { href: "/admin/promos", label: "Promo codes", icon: Tag },
  { href: "/admin/reports", label: "Reports", icon: BarChart3 },
];

const DEMO_PIN = "1234"; // production: Supabase Auth with staff roles

function Login({ onIn }: { onIn: () => void }) {
  const [pin, setPin] = useState("");
  const [err, setErr] = useState("");
  return (
    <div className="grid min-h-screen place-items-center bg-char p-6">
      <form
        className="w-full max-w-sm rounded-3xl bg-paper p-8"
        onSubmit={(e) => {
          e.preventDefault();
          if (pin === DEMO_PIN) {
            sessionStorage.setItem("eo-admin", "1");
            onIn();
          } else setErr("Wrong PIN.");
        }}
      >
        <Logo />
        <h1 className="font-display mt-6 text-3xl font-semibold">Restaurant dashboard</h1>
        <label htmlFor="pin" className="label mt-6">Staff PIN</label>
        <input id="pin" type="password" inputMode="numeric" className="field" value={pin} onChange={(e) => setPin(e.target.value)} autoFocus />
        {err && <p className="mt-2 text-sm font-semibold text-ember-dark">{err}</p>}
        <p className="mt-2 text-xs text-muted">Sample PIN: 1234</p>
        <button className="btn btn-primary mt-6 w-full">Sign in</button>
      </form>
    </div>
  );
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const hydrated = useHydrated();
  const stored = useSyncExternalStore(
    () => () => {},
    () => sessionStorage.getItem("eo-admin") === "1",
    () => null,
  );
  const [signedIn, setAuthed] = useState<boolean | null>(null);
  const authed = signedIn ?? stored;
  const newCount = useStore((s) => s.orders.filter((o) => o.status === "new").length);
  const busy = useStore((s) => s.settings.busy);
  const update = useStore((s) => s.updateSettings);

  if (authed === null || !hydrated) return <div className="min-h-screen bg-char" />;
  if (!authed) return <Login onIn={() => setAuthed(true)} />;

  return (
    <div className="min-h-screen bg-[#f3efe8] lg:grid lg:grid-cols-[260px_1fr]">
      <aside className="flex flex-col bg-char text-white lg:sticky lg:top-0 lg:h-screen">
        <div className="flex items-center justify-between p-5">
          <Logo light />
        </div>
        <nav aria-label="Dashboard" className="no-scrollbar flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-col lg:overflow-visible">
          {NAV.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className={cx(
                "flex min-h-11 shrink-0 items-center gap-3 rounded-xl px-3 text-sm font-semibold transition",
                path === href ? "bg-white text-ink" : "text-white/70 hover:bg-white/10 hover:text-white",
              )}
            >
              <Icon className="h-4 w-4" />
              {label}
              {href === "/admin" && newCount > 0 && (
                <span className="ml-auto grid h-6 min-w-6 place-items-center rounded-full bg-ember px-1.5 text-xs text-white">{newCount}</span>
              )}
            </Link>
          ))}
        </nav>
        <div className="mt-auto hidden space-y-2 p-4 lg:block">
          <label className="flex min-h-11 cursor-pointer items-center justify-between rounded-xl bg-white/5 px-3 text-sm font-semibold">
            Pause new orders
            <input type="checkbox" checked={busy} onChange={(e) => update({ busy: e.target.checked })} className="h-5 w-5 accent-[var(--ember)]" />
          </label>
          <Link href="/" target="_blank" className="flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm text-white/70 hover:text-white">
            <ExternalLink className="h-4 w-4" /> View website
          </Link>
          <button
            onClick={() => {
              sessionStorage.removeItem("eo-admin");
              setAuthed(false);
            }}
            className="flex min-h-11 w-full items-center gap-2 rounded-xl px-3 text-sm text-white/70 hover:text-white"
          >
            <LogOut className="h-4 w-4" /> Sign out
          </button>
        </div>
      </aside>
      <main id="main" className="min-w-0 p-5 lg:p-10">{children}</main>
    </div>
  );
}
