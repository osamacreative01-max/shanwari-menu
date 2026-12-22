"use client";

import { useEffect, useMemo, useState } from "react";
import { Download, Search } from "lucide-react";
import { cx, money } from "@/lib/utils";
import { downloadFile, euros, toCsv } from "@/lib/csv";

type Customer = {
  name: string;
  phone: string;
  email: string;
  address: string;
  orders: number;
  spent: number;
  firstOrder: number | null;
  lastOrder: number | null;
  marketingOptIn: boolean;
  account: boolean;
  accountCreated: number | null;
};

const date = (t: number | null) => (t ? new Date(t).toLocaleDateString("fr-FR", { timeZone: "Europe/Paris" }) : "");

export default function Customers() {
  const [list, setList] = useState<Customer[] | null>(null);
  const [error, setError] = useState("");
  const [q, setQ] = useState("");
  const [onlyOptIn, setOnlyOptIn] = useState(false);

  useEffect(() => {
    fetch("/api/admin/customers", { cache: "no-store" })
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) throw new Error(d.error || "Couldn’t load customers.");
        setList(d.customers);
      })
      .catch((e) => setError((e as Error).message));
  }, []);

  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    return (list ?? []).filter(
      (c) => (!onlyOptIn || c.marketingOptIn) && (!s || [c.name, c.phone, c.email, c.address].some((v) => v.toLowerCase().includes(s))),
    );
  }, [list, q, onlyOptIn]);

  const optIns = (list ?? []).filter((c) => c.marketingOptIn).length;

  const exportCsv = () => {
    const rows: (string | number)[][] = [
      ["Nom", "Téléphone", "E-mail", "Adresse", "Commandes", "Total dépensé (€)", "Première commande", "Dernière commande", "Accepte les offres", "Compte client", "Compte créé le"],
      ...shown.map((c) => [
        c.name,
        c.phone,
        c.email,
        c.address,
        c.orders,
        euros(c.spent),
        date(c.firstOrder),
        date(c.lastOrder),
        c.marketingOptIn ? "Oui" : "Non",
        c.account ? "Oui" : "Non",
        date(c.accountCreated),
      ]),
    ];
    const d = new Date();
    downloadFile(`clients-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}.csv`, toCsv(rows));
  };

  return (
    <div className="max-w-6xl">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl font-semibold">Customers</h1>
          <p className="mt-1 text-muted">
            {list ? `${list.length} customers · ${optIns} accept offers by email` : "Everyone who ordered or made an account."}
          </p>
        </div>
        <button onClick={exportCsv} disabled={!shown.length} className="btn btn-primary btn-sm">
          <Download className="h-4 w-4" /> Download {onlyOptIn || q ? "this list" : "all"} (Excel)
        </button>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <label className="relative min-w-64 flex-1">
          <span className="sr-only">Search customers</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input className="field !pl-9" placeholder="Search name, phone, email or address" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
        <label className="flex min-h-11 cursor-pointer items-center gap-2 rounded-xl bg-white px-3 text-sm font-semibold">
          <input type="checkbox" checked={onlyOptIn} onChange={(e) => setOnlyOptIn(e.target.checked)} className="h-4 w-4 accent-[var(--ember)]" />
          Only customers who accept offers
        </label>
      </div>

      <p className="mt-3 text-xs text-muted">
        Personal data (RGPD): keep this file private, use it only for the restaurant, and send offers only to customers marked “Yes” for offers.
      </p>

      {error && <p role="alert" className="mt-6 rounded-2xl bg-red-600 p-4 text-sm font-semibold text-white">{error}</p>}
      {!list && !error && <p className="mt-8 text-muted">Loading…</p>}
      {list && shown.length === 0 && <p className="mt-8 rounded-2xl bg-white p-6 text-muted">No customers match.</p>}

      {shown.length > 0 && (
        <div className="mt-6 overflow-x-auto rounded-2xl bg-white">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead className="border-b border-line text-xs uppercase tracking-wide text-muted">
              <tr>
                <th className="p-4">Customer</th>
                <th className="p-4">Contact</th>
                <th className="p-4 text-right">Orders</th>
                <th className="p-4 text-right">Spent</th>
                <th className="p-4">Last order</th>
                <th className="p-4">Offers</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((c, i) => (
                <tr key={i} className="border-b border-line/60 last:border-0">
                  <td className="p-4">
                    <p className="font-semibold">{c.name || "—"}</p>
                    {c.address && <p className="text-xs text-muted">{c.address}</p>}
                    {c.account && <span className="mt-1 inline-block rounded-full bg-ink/5 px-2 py-0.5 text-[11px] font-semibold">Account</span>}
                  </td>
                  <td className="p-4">
                    {c.phone && (
                      <a className="block hover:text-ember" href={`tel:${c.phone.replace(/\s/g, "")}`}>
                        {c.phone}
                      </a>
                    )}
                    {c.email && (
                      <a className="block break-all text-muted hover:text-ember" href={`mailto:${c.email}`}>
                        {c.email}
                      </a>
                    )}
                  </td>
                  <td className="p-4 text-right tabular-nums">{c.orders}</td>
                  <td className="p-4 text-right tabular-nums">{money(c.spent)}</td>
                  <td className="p-4">{date(c.lastOrder) || <span className="text-muted">Not yet</span>}</td>
                  <td className="p-4">
                    <span className={cx("rounded-full px-2 py-0.5 text-xs font-bold", c.marketingOptIn ? "bg-green-100 text-green-800" : "bg-ink/5 text-muted")}>
                      {c.marketingOptIn ? "Yes" : "No"}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
