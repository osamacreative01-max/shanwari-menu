"use client";

import { useEffect, useMemo, useState } from "react";
import QRCode from "qrcode";
import { Printer } from "lucide-react";
import { useStore } from "@/lib/store";

/**
 * One QR code per table. Scanning it opens the menu with ?table=N, and the
 * order reaches Live orders as "eat in · table N".
 */
export default function TablesPage() {
  const name = useStore((s) => s.settings.name);
  const [count, setCount] = useState(10);
  const [origin] = useState(() => (typeof window === "undefined" ? "" : window.location.origin));
  const [codes, setCodes] = useState<Record<string, string>>({});

  const tables = useMemo(() => Array.from({ length: Math.max(1, Math.min(60, count)) }, (_, i) => String(i + 1)), [count]);

  useEffect(() => {
    let live = true;
    Promise.all(
      tables.map(async (t) => [t, await QRCode.toString(`${origin}/menu?table=${t}`, { type: "svg", margin: 1, errorCorrectionLevel: "M" })] as const),
    ).then((pairs) => live && setCodes(Object.fromEntries(pairs)));
    return () => {
      live = false;
    };
  }, [tables, origin]);

  return (
    <>
      <style>{`@media print {
        body * { visibility: hidden; }
        #qr-sheet, #qr-sheet * { visibility: visible; }
        #qr-sheet { position: absolute; inset: 0; }
        .qr-card { break-inside: avoid; }
      }`}</style>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl font-semibold">Table QR codes</h1>
          <p className="mt-1 max-w-xl text-muted">
            Print these and stick one on each table. Customers scan, order from their phone, and the order arrives in Live orders as
            “table N”. They pay at the counter.
          </p>
        </div>
        <div className="flex items-end gap-3">
          <div>
            <label className="label" htmlFor="qr-count">Number of tables</label>
            <input id="qr-count" type="number" min={1} max={60} className="field w-28" value={count} onChange={(e) => setCount(Number(e.target.value) || 1)} />
          </div>
          <button onClick={() => window.print()} className="btn btn-primary"><Printer className="h-4 w-4" /> Print</button>
        </div>
      </div>

      <div id="qr-sheet" className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-4 print:grid-cols-3">
        {tables.map((t) => (
          <div key={t} className="qr-card flex flex-col items-center rounded-2xl border border-line bg-white p-4 text-center">
            <p className="font-display text-xl">{name}</p>
            <div className="mt-2 w-full max-w-[180px]" aria-label={`QR code for table ${t}`} role="img" dangerouslySetInnerHTML={{ __html: codes[t] ?? "" }} />
            <p className="mt-2 text-2xl font-bold">Table {t}</p>
            <p className="text-xs text-muted">Scannez pour commander</p>
          </div>
        ))}
      </div>
      <p className="mt-4 text-xs text-muted">Codes point to {origin}/menu?table=N. If the site moves to its own domain, print them again from there.</p>
    </>
  );
}
