"use client";

import { useEffect, useState } from "react";
import { Star } from "lucide-react";
import { cx } from "@/lib/utils";

type Review = { id: string; rating: number; comment: string; at: number; name: string };

function Stars({ n }: { n: number }) {
  return (
    <span className="flex gap-0.5 text-ember" aria-label={`${n} étoiles sur 5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} aria-hidden className={cx("h-4 w-4", i <= n ? "fill-current" : "text-line")} />
      ))}
    </span>
  );
}

function Card({ r, hidden }: { r: Review; hidden?: boolean }) {
  return (
    <li aria-hidden={hidden} className="flex w-[300px] shrink-0 flex-col rounded-[22px] bg-white p-6 shadow-sm sm:w-[340px]">
      <Stars n={r.rating} />
      <p className="mt-4 line-clamp-5 flex-1 leading-relaxed">« {r.comment} »</p>
      <p className="mt-5 text-sm">
        <b>{r.name}</b>
        <span className="text-muted"> · {new Date(r.at).toLocaleDateString("fr-FR", { timeZone: "Europe/Paris", month: "long", year: "numeric" })}</span>
      </p>
    </li>
  );
}

/**
 * Customer reviews the owner picked on the Feedback page, as a moving strip
 * (hover or focus pauses it; reduced motion shows a scrollable row instead).
 * Hidden until there is at least one review to show.
 */
export default function Reviews() {
  const [reviews, setReviews] = useState<Review[]>([]);

  useEffect(() => {
    fetch("/api/reviews")
      .then((r) => r.json())
      .then((d) => setReviews(d.reviews ?? []))
      .catch(() => {});
  }, []);

  if (reviews.length === 0) return null;
  // A strip needs enough cards to fill the screen; with a few, just show them in a row.
  const moving = reviews.length >= 4;

  return (
    <section className="bg-paper py-20" aria-labelledby="avis-title">
      <div className="wrap text-center">
        <h2 id="avis-title" className="font-display text-[clamp(2.8rem,6vw,4.6rem)]">
          Ils ont goûté, <span className="font-script text-[0.8em] font-bold text-ember">ils en parlent</span>
        </h2>
        <p className="mt-3 text-muted">
          Avis laissés par nos clients après leur commande, sélectionnés par le restaurant.
        </p>
      </div>
      {moving ? (
        <div className="marquee-wrap reviews-strip mt-12 overflow-hidden">
          <ul className="marquee flex w-max gap-5 pl-5" style={{ animationDuration: `${reviews.length * 9}s` }}>
            {[...reviews, ...reviews].map((r, k) => (
              <Card key={`${r.id}-${k}`} r={r} hidden={k >= reviews.length} />
            ))}
          </ul>
        </div>
      ) : (
        <ul className="wrap no-scrollbar mt-12 flex justify-start gap-5 overflow-x-auto pb-2 md:justify-center">
          {reviews.map((r) => (
            <Card key={r.id} r={r} />
          ))}
        </ul>
      )}
    </section>
  );
}
