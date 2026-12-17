"use client";

import { useEffect } from "react";
import { Utensils, X } from "lucide-react";
import { useStore } from "@/lib/store";

const KEY = "eo:table";
const VALID = /^[A-Za-z0-9-]{1,10}$/;

/**
 * A QR code on a table opens the site with ?table=4. From then on, in this
 * browser tab, orders are "sur place · table 4" until the customer cancels.
 */
export default function TableMode() {
  const table = useStore((s) => s.table);
  const setTable = useStore((s) => s.setTable);

  useEffect(() => {
    const fromUrl = new URLSearchParams(window.location.search).get("table")?.trim();
    const t = fromUrl && VALID.test(fromUrl) ? fromUrl : sessionStorage.getItem(KEY);
    if (t && VALID.test(t)) {
      sessionStorage.setItem(KEY, t);
      setTable(t);
    }
  }, [setTable]);

  if (!table) return null;
  return (
    <div className="bg-leaf text-white">
      <div className="wrap flex min-h-11 items-center justify-between gap-3 py-1.5 text-sm font-semibold">
        <span className="flex items-center gap-2">
          <Utensils className="h-4 w-4 shrink-0" /> Table {table} · sur place<span className="hidden sm:inline">, servie à votre table</span>
        </span>
        <button
          onClick={() => {
            sessionStorage.removeItem(KEY);
            setTable(null);
          }}
          className="flex items-center gap-1 rounded-full px-2 py-1 text-xs hover:bg-white/15"
        >
          <X className="h-3.5 w-3.5" /> Annuler
        </button>
      </div>
    </div>
  );
}
