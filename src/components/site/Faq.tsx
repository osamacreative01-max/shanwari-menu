"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { Plus } from "lucide-react";
import { useStore } from "@/lib/store";
import { cx, money } from "@/lib/utils";
import type { Settings } from "@/lib/types";

type Topic = "commande" | "livraison" | "paiement" | "allergenes";
type QA = { topic: Topic; q: string; a: ReactNode; text: string };

const TOPICS: { id: Topic | "all"; label: string }[] = [
  { id: "all", label: "Tout" },
  { id: "commande", label: "Commande" },
  { id: "livraison", label: "Livraison" },
  { id: "paiement", label: "Paiement" },
  { id: "allergenes", label: "Allergènes" },
];

const hoursText = (s: Settings) => {
  const open = s.hours.filter((h) => !h.closed);
  if (!open.length) return "Nos horaires seront bientôt indiqués.";
  const same = open.every((h) => h.open === open[0].open && h.close === open[0].close);
  if (same && open.length === 7) return `Tous les jours de ${open[0].open} à ${open[0].close}.`;
  return open.map((h) => `${h.day} ${h.open}–${h.close}`).join(", ") + ".";
};

/** Answers built from the restaurant's own settings, so they stay right when hours, zones or fees change. */
function questions(s: Settings): QA[] {
  const tel = s.phone ? ` au ${s.phone}` : "";
  const zones = s.zones.map((z) => `${z.name} (${z.outwardCodes.join(", ")}) : ${z.fee ? money(z.fee) : "livraison gratuite"}${z.minOrder ? `, minimum ${money(z.minOrder)}` : ""}${z.freeOver ? `, gratuite dès ${money(z.freeOver)}` : ""}`);
  const pay = s.acceptCash ? "en espèces ou par carte bancaire" : "par carte bancaire";
  const list: QA[] = [
    {
      topic: "commande",
      q: "Comment passer commande ?",
      text: "Choisissez vos plats sur la carte, ajoutez-les au panier puis cliquez sur Commander. Pas besoin de créer un compte.",
      a: <>Choisissez vos plats sur <Link className="font-semibold underline" href="/menu">la carte</Link>, ajoutez-les au panier puis cliquez sur « Commander ». Pas besoin de créer un compte.</>,
    },
    {
      topic: "commande",
      q: "Puis-je commander pour plus tard ?",
      text: "Oui : au moment de commander, choisissez « Dès que possible » ou une heure précise de la journée.",
      a: <>Oui : au moment de commander, choisissez « Dès que possible » ou une heure précise de la journée.</>,
    },
    {
      topic: "commande",
      q: "Comment suivre ma commande ?",
      text: "Après la commande, une page de suivi se met à jour toute seule : acceptée, en préparation, en livraison. Avec un compte, retrouvez toutes vos commandes dans Mes commandes et recommandez en un clic.",
      a: <>Après la commande, une page de suivi se met à jour toute seule : acceptée, en préparation, en livraison. Avec un compte, retrouvez vos commandes dans <Link className="font-semibold underline" href="/compte">Mes commandes</Link> et recommandez en un clic.</>,
    },
    {
      topic: "commande",
      q: "Je veux modifier ou annuler ma commande.",
      text: `Appelez-nous${tel} le plus vite possible, avant que la commande parte en cuisine.`,
      a: <>Appelez-nous{s.phone ? <> au <a className="font-semibold underline" href={`tel:${s.phone.replace(/[^\d+]/g, "")}`}>{s.phone}</a></> : ""} le plus vite possible, avant que la commande parte en cuisine.</>,
    },
    {
      topic: "commande",
      q: "Quels sont vos horaires ?",
      text: hoursText(s),
      a: <>{hoursText(s)}</>,
    },
    {
      topic: "commande",
      q: "Je mange sur place, comment commander ?",
      text: "Scannez le QR code de votre table : la commande arrive en cuisine avec le numéro de table et on vous l’apporte. Vous payez au comptoir.",
      a: <>Scannez le QR code de votre table : la commande arrive en cuisine avec le numéro de table et on vous l’apporte. Vous payez au comptoir.</>,
    },
  ];
  if (s.acceptDelivery && s.zones.length) {
    list.push(
      {
        topic: "livraison",
        q: "Où livrez-vous et combien ça coûte ?",
        text: zones.join(". ") + ".",
        a: <ul className="list-disc space-y-1 pl-5">{zones.map((z) => <li key={z}>{z}</li>)}</ul>,
      },
      {
        topic: "livraison",
        q: "En combien de temps suis-je livré ?",
        text: `En général en ${s.deliveryMinutes} minutes environ, un peu plus aux heures de pointe. L’heure prévue s’affiche sur la page de suivi.`,
        a: <>En général en {s.deliveryMinutes} minutes environ, un peu plus aux heures de pointe. L’heure prévue s’affiche sur la page de suivi.</>,
      },
    );
  }
  if (s.acceptCollection) {
    list.push({
      topic: "livraison",
      q: "Puis-je venir chercher ma commande ?",
      text: `Oui, choisissez « À emporter ». Elle est prête en ${s.prepMinutes} minutes environ, ${s.address || "au restaurant"}.`,
      a: <>Oui, choisissez « À emporter ». Elle est prête en {s.prepMinutes} minutes environ, {s.address || "au restaurant"}.</>,
    });
  }
  list.push(
    {
      topic: "paiement",
      q: "Comment payer ?",
      text: `Vous payez à la livraison ou au retrait, ${pay}. Rien n’est débité en ligne.`,
      a: <>Vous payez à la livraison ou au retrait, {pay}. Rien n’est débité en ligne.</>,
    },
    {
      topic: "paiement",
      q: "Où entrer un code promo ?",
      text: "Dans votre récapitulatif, au moment de commander, case « Code promo ».",
      a: <>Dans votre récapitulatif, au moment de commander, case « Code promo ».</>,
    },
  );
  if (s.pizzaDeals) {
    list.push({
      topic: "paiement",
      q: "Comment marchent les offres pizzas ?",
      text: "À emporter, 1 pizza achetée = 1 offerte (la moins chère). En livraison, la 2ème à −50 %, et pour 3 pizzas la moins chère est offerte. La remise se fait toute seule dans le panier.",
      a: <>À emporter, 1 pizza achetée = 1 offerte (la moins chère). En livraison, la 2ème à −50 %, et pour 3 pizzas la moins chère est offerte. La remise se fait toute seule dans le panier.</>,
    },);
  }
  list.push(
    {
      topic: "allergenes",
      q: "Où voir les allergènes ?",
      text: "Chaque plat indique les 14 allergènes réglementaires, et le tableau complet est sur la page Allergènes. Sur la carte, le filtre « Éviter un allergène » masque les plats concernés.",
      a: <>Chaque plat indique les 14 allergènes réglementaires, et le tableau complet est sur la page <Link className="font-semibold underline" href="/allergens">Allergènes</Link>. Sur la carte, le filtre « Éviter un allergène » masque les plats concernés.</>,
    },
    {
      topic: "allergenes",
      q: "J’ai une allergie, que faire ?",
      text: "Indiquez-la dans la case « Allergie ou intolérance » au moment de commander : nous vous appelons avant de cuisiner si besoin. Notre cuisine manipule les 14 allergènes, nous ne pouvons pas exclure les traces.",
      a: <>Indiquez-la dans la case « Allergie ou intolérance » au moment de commander : nous vous appelons avant de cuisiner si besoin. Notre cuisine manipule les 14 allergènes, nous ne pouvons pas exclure les traces.</>,
    },
  );
  return list;
}

/** Questions fréquentes, filterable by topic, with FAQPage data for search engines. */
export default function Faq() {
  const s = useStore((st) => st.settings);
  const [topic, setTopic] = useState<Topic | "all">("all");
  const all = questions(s);
  const shown = topic === "all" ? all : all.filter((x) => x.topic === topic);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: all.map((x) => ({ "@type": "Question", name: x.q, acceptedAnswer: { "@type": "Answer", text: x.text } })),
  };

  return (
    <section id="faq" className="bg-white py-24" aria-labelledby="faq-title">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <div className="wrap max-w-3xl">
        <h2 id="faq-title" className="font-display text-center text-[clamp(2.8rem,6vw,4.6rem)]">
          Vos questions, <span className="font-script text-[0.8em] font-bold text-ember">nos réponses</span>
        </h2>
        <div role="group" aria-label="Filtrer les questions" className="no-scrollbar mt-8 flex gap-2 overflow-x-auto pb-1 sm:justify-center">
          {TOPICS.map((t) => (
            <button
              key={t.id}
              onClick={() => setTopic(t.id)}
              aria-pressed={topic === t.id}
              className={cx("min-h-11 shrink-0 rounded-full border px-5 text-sm font-bold transition", topic === t.id ? "border-ink bg-ink text-white" : "border-line hover:border-ink/40")}
            >
              {t.label}
            </button>
          ))}
        </div>
        <ul className="mt-8 divide-y divide-line rounded-[22px] border border-line">
          {shown.map((x) => (
            <li key={x.q}>
              <details className="faq group">
                <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 font-bold [&::-webkit-details-marker]:hidden">
                  {x.q}
                  <Plus aria-hidden className="h-5 w-5 shrink-0 text-ember transition-transform duration-300 group-open:rotate-45" />
                </summary>
                <div className="faq-answer px-5 pb-5 leading-relaxed text-muted">{x.a}</div>
              </details>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
