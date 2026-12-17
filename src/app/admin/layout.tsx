"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { SignIn, SignOutButton } from "@clerk/nextjs";
import { ClipboardList, UtensilsCrossed, Settings, Type, Tag, BarChart3, ExternalLink, LogOut, Users, Star, ShoppingBasket, UserCog, QrCode } from "lucide-react";
import { Logo } from "@/components/site/Header";
import { useStore } from "@/lib/store";
import { cx } from "@/lib/utils";

/** Owners see everything; staff and the kitchen login see the pages ticked for them on the Team page. Team is owner-only. */
const NAV = [
  { href: "/admin", section: "orders", label: "Live orders", icon: ClipboardList },
  { href: "/admin/counter", section: "counter", label: "Counter order", icon: ShoppingBasket },
  { href: "/admin/menu", section: "menu", label: "Menu", icon: UtensilsCrossed },
  { href: "/admin/settings", section: "hours", label: "Hours and delivery", icon: Settings },
  { href: "/admin/content", section: "content", label: "Website text", icon: Type },
  { href: "/admin/promos", section: "promos", label: "Promo codes", icon: Tag },
  { href: "/admin/reports", section: "reports", label: "Reports", icon: BarChart3 },
  { href: "/admin/customers", section: "customers", label: "Customers", icon: Users },
  { href: "/admin/feedback", section: "feedback", label: "Feedback", icon: Star },
  { href: "/admin/tables", section: "tables", label: "Table QR codes", icon: QrCode },
  { href: "/admin/team", label: "Team", icon: UserCog },
];

function Login({ onIn }: { onIn: () => void }) {
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <div className="grid min-h-screen place-items-center bg-char p-6">
      <form
        className="w-full max-w-sm rounded-3xl bg-paper p-8"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setErr("");
          const res = await fetch("/api/admin/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password }) });
          const data = await res.json().catch(() => ({}));
          setBusy(false);
          if (res.ok) onIn();
          else setErr(data.error || "Couldn’t sign in.");
        }}
      >
        <Logo />
        <h1 className="font-display mt-6 text-3xl font-semibold">Restaurant dashboard</h1>
        <label htmlFor="pw" className="label mt-6">Staff password</label>
        <input id="pw" type="password" autoComplete="current-password" className="field" value={password} onChange={(e) => setPassword(e.target.value)} autoFocus />
        {err && <p role="alert" className="mt-2 text-sm font-semibold text-ember-dark">{err}</p>}
        <button className="btn btn-primary mt-6 w-full" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
      </form>
    </div>
  );
}

/** Dashboard sign-in when Clerk is on: only emails in ADMIN_EMAILS get in. */
function ClerkLogin({ me }: { me: Me }) {
  return (
    <div className="grid min-h-screen place-items-center bg-char p-6">
      {!me.signedIn ? (
        <SignIn routing="hash" forceRedirectUrl="/admin" signUpForceRedirectUrl="/admin" />
      ) : (
        <div className="w-full max-w-sm rounded-3xl bg-paper p-8">
          <Logo />
          <h1 className="font-display mt-6 text-3xl font-semibold">No dashboard access</h1>
          <p className="mt-3 text-sm text-muted">
            {me.adminListSet
              ? `${me.email ?? "This account"} is not on the staff list. Sign in with the restaurant’s email address.`
              : "No staff email is set yet. Add ADMIN_EMAILS in Vercel, then redeploy."}
          </p>
          <SignOutButton redirectUrl="/admin">
            <button className="btn btn-primary mt-6 w-full">Use another account</button>
          </SignOutButton>
        </div>
      )}
    </div>
  );
}

/** Shows whether the last change reached the server. */
function SaveBadge() {
  const save = useStore((s) => s.save);
  if (save.status === "idle") return null;
  return (
    <div
      role="status"
      className={cx(
        "fixed bottom-5 right-5 z-50 max-w-sm rounded-full px-4 py-2 text-sm font-semibold shadow-lg",
        save.status === "error" ? "rounded-2xl bg-red-600 text-white" : save.status === "saving" ? "bg-ink text-white" : "bg-leaf text-white",
      )}
    >
      {save.status === "saving" ? "Saving…" : save.status === "saved" ? "Saved. Live on the website." : `Not saved: ${save.message}`}
    </div>
  );
}

type Me = {
  admin: boolean;
  role?: "owner" | "staff" | "kitchen" | null;
  sections?: string[];
  database: "supabase" | "local" | "none";
  clerk?: boolean;
  signedIn?: boolean;
  email?: string | null;
  adminListSet?: boolean;
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const [me, setMe] = useState<Me | null>(null);
  const newCount = useStore((s) => s.orders.filter((o) => o.status === "new").length);
  const busy = useStore((s) => s.settings.busy);
  const setBusy = useStore((s) => s.setBusy);

  const checkMe = useCallback(() => {
    fetch("/api/admin/me", { cache: "no-store" })
      .then((r) => r.json())
      .then(setMe)
      .catch(() => setMe({ admin: false, database: "none" }));
  }, []);

  const clerkRef = useRef(false);
  useEffect(() => {
    clerkRef.current = Boolean(me?.clerk);
  }, [me?.clerk]);

  useEffect(() => {
    checkMe();
    let retry: ReturnType<typeof setTimeout> | undefined;
    const out = () => {
      // With Clerk, a 401 can just mean the session cookie was being refreshed
      // (for example right after Google sign-in): ask the server again shortly.
      if (clerkRef.current) {
        clearTimeout(retry);
        retry = setTimeout(checkMe, 1500);
      } else setMe((m) => (m ? { ...m, admin: false } : m));
    };
    window.addEventListener("eo:signed-out", out);
    return () => {
      clearTimeout(retry);
      window.removeEventListener("eo:signed-out", out);
    };
  }, [checkMe]);

  // Orders refresh every 5 seconds while the dashboard is open.
  useEffect(() => {
    if (!me?.admin) return;
    const load = () => useStore.getState().loadOrders().catch(() => {});
    load();
    if (me.sections?.includes("promos")) useStore.getState().loadPromos().catch(() => {});
    const t = setInterval(load, 5000);
    return () => clearInterval(t);
  }, [me?.admin, me?.sections]);

  if (!me) return <div className="min-h-screen bg-char" />;
  if (!me.admin) return me.clerk ? <ClerkLogin me={me} /> : <Login onIn={checkMe} />;
  const nav = NAV.filter((n) => me.role === "owner" || (!!n.section && !!me.sections?.includes(n.section)));
  const allowed = nav.some((n) => n.href === path);

  return (
    <div className="min-h-screen bg-[#f3efe8] lg:grid lg:grid-cols-[210px_1fr] xl:grid-cols-[260px_1fr]">
      <aside className="flex flex-col bg-char text-white lg:sticky lg:top-0 lg:h-screen">
        <div className="flex items-center justify-between p-5">
          <Logo light />
        </div>
        <nav aria-label="Dashboard" className="no-scrollbar flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-col lg:overflow-visible">
          {nav.map(({ href, label, icon: Icon }) => (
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
            <input type="checkbox" checked={busy} onChange={(e) => setBusy(e.target.checked)} className="h-5 w-5 accent-[var(--ember)]" />
          </label>
          <Link href="/" target="_blank" className="flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm text-white/70 hover:text-white">
            <ExternalLink className="h-4 w-4" /> View website
          </Link>
          {me.clerk ? (
            <SignOutButton redirectUrl="/admin">
              <button className="flex min-h-11 w-full items-center gap-2 rounded-xl px-3 text-sm text-white/70 hover:text-white">
                <LogOut className="h-4 w-4" /> Sign out
              </button>
            </SignOutButton>
          ) : (
            <button
              onClick={async () => {
                await fetch("/api/admin/logout", { method: "POST" });
                setMe({ ...me, admin: false });
              }}
              className="flex min-h-11 w-full items-center gap-2 rounded-xl px-3 text-sm text-white/70 hover:text-white"
            >
              <LogOut className="h-4 w-4" /> Sign out
            </button>
          )}
        </div>
      </aside>
      <main id="main" className="min-w-0 p-5 lg:p-6 xl:p-10">
        {me.database === "none" && (
          <p role="alert" className="mb-6 rounded-2xl bg-red-600 p-4 text-sm font-semibold text-white">
            No database is connected, so changes can’t be saved. Add the Supabase keys in Vercel (see README), then redeploy.
          </p>
        )}
        {allowed ? (
          children
        ) : (
          <div className="mx-auto mt-16 max-w-md rounded-3xl bg-white p-8 text-center">
            <h1 className="font-display text-3xl font-semibold">Not for your account</h1>
            <p className="mt-2 text-muted">
              {nav.length ? `Your account can use: ${nav.map((n) => n.label).join(", ")}.` : "The owner hasn't given your account any pages yet."} Ask the owner if you need more.
            </p>
            {nav[0] && <Link href={nav[0].href} className="btn btn-primary mt-6">Go to {nav[0].label}</Link>}
          </div>
        )}
      </main>
      <SaveBadge />
    </div>
  );
}
