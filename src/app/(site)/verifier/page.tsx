"use client";

import { useEffect, useState } from "react";
import { ShieldCheck, ShieldAlert } from "lucide-react";
import { money } from "@/lib/utils";

type Result =
  | { valid: true; number: number; createdAt: number; total: number; status: string; paid?: boolean }
  | { valid: false; error?: string };

const STATUS: Record<string, string> = {
  new: "envoyée",
  accepted: "acceptée",
  preparing: "en préparation",
  ready: "prête",
  out: "en livraison",
  completed: "terminée",
  rejected: "annulée",
};

/** Lets anyone check that a Watan Grill receipt is genuine (QR code on the ticket, or number + code typed in). */
export default function VerifyReceipt() {
  const [number, setNumber] = useState("");
  const [code, setCode] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const [busy, setBusy] = useState(false);

  const check = async (query: string) => {
    setBusy(true);
    try {
      const r = await fetch(`/api/receipt?${query}`, { cache: "no-store" });
      setResult(await r.json());
    } catch {
      setResult({ valid: false, error: "Vérification impossible pour le moment. Réessayez." });
    } finally {
      setBusy(false);
    }
  };

  // Opened from the QR code on the ticket: ?id=…&code=…
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const id = q.get("id");
    const c = q.get("code");
    if (id && c) {
      fetch(`/api/receipt?${new URLSearchParams({ id, code: c })}`, { cache: "no-store" })
        .then((r) => r.json())
        .then(setResult)
        .catch(() => setResult({ valid: false, error: "Vérification impossible pour le moment. Réessayez." }));
    }
  }, []);

  return (
    <section className="wrap max-w-xl py-16">
      <h1 className="font-display text-5xl font-semibold">Vérifier un ticket</h1>
      <p className="mt-3 text-muted">
        Chaque ticket Watan Grill porte un code de vérification. Scannez le QR code du ticket, ou tapez son numéro et son code.
      </p>

      <form
        className="mt-8 grid gap-3 rounded-3xl bg-white p-6 sm:grid-cols-[1fr_1fr_auto] sm:items-end"
        onSubmit={(e) => {
          e.preventDefault();
          check(new URLSearchParams({ number: number.replace(/\D/g, ""), code }).toString());
        }}
      >
        <div>
          <label className="label" htmlFor="v-number">N° de ticket</label>
          <input id="v-number" className="field" inputMode="numeric" placeholder="1005" value={number} onChange={(e) => setNumber(e.target.value)} required />
        </div>
        <div>
          <label className="label" htmlFor="v-code">Code</label>
          <input id="v-code" className="field uppercase" placeholder="3F9A-0C21" value={code} onChange={(e) => setCode(e.target.value)} maxLength={9} required />
        </div>
        <button className="btn btn-primary" disabled={busy}>{busy ? "…" : "Vérifier"}</button>
      </form>

      {result && (
        <div role="status" className={`mt-6 flex gap-4 rounded-3xl p-6 ${result.valid ? "bg-green-50 text-green-900" : "bg-red-50 text-red-800"}`}>
          {result.valid ? <ShieldCheck className="h-8 w-8 shrink-0" /> : <ShieldAlert className="h-8 w-8 shrink-0" />}
          {result.valid ? (
            <div>
              <p className="text-lg font-bold">Ticket authentique</p>
              <p className="mt-1">
                Commande n° {result.number} du {new Date(result.createdAt).toLocaleString("fr-FR", { timeZone: "Europe/Paris", dateStyle: "long", timeStyle: "short" })}
              </p>
              <p>Total : <b>{money(result.total)}</b> · Commande {STATUS[result.status] ?? result.status}</p>
              {result.paid !== undefined && <p>{result.paid ? "Réglée au comptoir." : "Pas encore réglée."}</p>}
              <p className="mt-2 text-sm">Si le montant ou la date du ticket papier sont différents, le ticket a été modifié.</p>
            </div>
          ) : (
            <div>
              <p className="text-lg font-bold">Ticket non reconnu</p>
              <p className="mt-1">{result.error ?? "Ce numéro et ce code ne correspondent à aucun ticket Watan Grill. Vérifiez la saisie."}</p>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
