"use client";

import { useEffect, useState } from "react";
import { Star } from "lucide-react";
import { cx } from "@/lib/utils";

type Feedback = {
  orderId: string;
  number: number;
  orderedAt: number;
  type: "delivery" | "collection";
  customer: string;
  phone: string;
  lines: string;
  rating: number;
  comment?: string;
  at: number;
  public?: boolean;
};

function Stars({ n, size = "h-4 w-4" }: { n: number; size?: string }) {
  return (
    <span className="inline-flex gap-0.5 text-ember" aria-label={`${n} out of 5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} className={cx(size, i <= Math.round(n) ? "fill-current" : "text-line")} />
      ))}
    </span>
  );
}

export default function FeedbackPage() {
  const [list, setList] = useState<Feedback[] | null>(null);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState<number | null>(null);

  useEffect(() => {
    fetch("/api/admin/feedback", { cache: "no-store" })
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) throw new Error(d.error || "Couldn’t load feedback.");
        setList(d.feedback);
      })
      .catch((e) => setError((e as Error).message));
  }, []);

  const all = list ?? [];
  const avg = all.length ? all.reduce((s, f) => s + f.rating, 0) / all.length : 0;
  const counts = [5, 4, 3, 2, 1].map((n) => ({ n, c: all.filter((f) => f.rating === n).length }));
  const shown = filter ? all.filter((f) => f.rating === filter) : all;
  const onSite = all.filter((f) => f.public).length;

  const setPublic = async (f: Feedback, value: boolean) => {
    setList((l) => l && l.map((x) => (x.orderId === f.orderId ? { ...x, public: value } : x)));
    const r = await fetch("/api/admin/feedback", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ orderId: f.orderId, public: value }) }).catch(() => null);
    if (!r?.ok) {
      setList((l) => l && l.map((x) => (x.orderId === f.orderId ? { ...x, public: !value } : x)));
      setError("Couldn’t save. Try again.");
    }
  };

  return (
    <div className="max-w-4xl">
      <h1 className="font-display text-4xl font-semibold">Feedback</h1>
      <p className="mt-1 text-muted">
        Customers can rate an order once it is delivered or collected. Tick <b>Show on website</b> on the reviews you want in the home page strip (first name and initial only). {onSite} shown now.
      </p>

      {error && <p role="alert" className="mt-6 rounded-2xl bg-red-600 p-4 text-sm font-semibold text-white">{error}</p>}
      {!list && !error && <p className="mt-8 text-muted">Loading…</p>}

      {list && (
        <div className="mt-8 grid gap-4 sm:grid-cols-[220px_1fr]">
          <div className="rounded-2xl bg-white p-5">
            <p className="text-sm text-muted">Average rating</p>
            <p className="font-display mt-1 text-5xl font-semibold tabular-nums">{all.length ? avg.toFixed(1).replace(".", ",") : "–"}</p>
            <Stars n={avg} size="h-5 w-5" />
            <p className="mt-2 text-sm text-muted">{all.length} review{all.length === 1 ? "" : "s"}</p>
          </div>
          <div className="space-y-1.5 rounded-2xl bg-white p-5">
            {counts.map(({ n, c }) => (
              <button
                key={n}
                onClick={() => setFilter(filter === n ? null : n)}
                aria-pressed={filter === n}
                className={cx("grid w-full grid-cols-[48px_1fr_32px] items-center gap-3 rounded-lg px-2 py-1 text-sm transition", filter === n ? "bg-ink/10" : "hover:bg-ink/5")}
              >
                <span className="font-semibold">{n} ★</span>
                <span className="h-2.5 overflow-hidden rounded-full bg-line">
                  <span className="block h-full rounded-full bg-ember" style={{ width: `${all.length ? (c / all.length) * 100 : 0}%` }} />
                </span>
                <span className="text-right tabular-nums">{c}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {list && shown.length === 0 && <p className="mt-8 rounded-2xl bg-white p-6 text-muted">{all.length ? "No reviews with this rating." : "No reviews yet."}</p>}

      <ul className="mt-6 space-y-3">
        {shown.map((f) => (
          <li key={f.orderId} className="rounded-2xl bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Stars n={f.rating} />
              <span className="text-xs text-muted">{new Date(f.at).toLocaleString("fr-FR", { timeZone: "Europe/Paris", dateStyle: "medium", timeStyle: "short" })}</span>
            </div>
            {f.comment ? <p className="mt-3">« {f.comment} »</p> : <p className="mt-3 text-sm text-muted">No comment.</p>}
            {f.comment && (
              <label className="mt-3 flex w-fit cursor-pointer items-center gap-2 rounded-full border border-line px-3 py-1.5 text-xs font-bold">
                <input type="checkbox" className="h-4 w-4 accent-ember" checked={!!f.public} onChange={(e) => setPublic(f, e.target.checked)} />
                Show on website
              </label>
            )}
            <p className="mt-3 text-xs text-muted">
              Order #{f.number} · {f.customer}
              {f.phone && (
                <>
                  {" · "}
                  <a className="hover:text-ember" href={`tel:${f.phone.replace(/\s/g, "")}`}>{f.phone}</a>
                </>
              )}
              {" · "}
              {f.type === "delivery" ? "Delivery" : "Collection"} · {f.lines}
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}
