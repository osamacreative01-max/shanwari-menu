"use client";

import { useStore } from "@/lib/store";

export default function LegalPage() {
  const s = useStore((st) => st.settings);
  return (
    <section className="wrap max-w-3xl py-16 leading-relaxed">
      <h1 className="font-display text-5xl font-semibold">Informations légales</h1>
      <p className="mt-4 rounded-2xl bg-gold/20 p-4 text-sm font-semibold">
        Texte provisoire. Le restaurant doit compléter et faire valider ces mentions (raison sociale, SIRET, hébergeur) avant la mise en ligne.
      </p>

      <h2 id="mentions" className="font-display mt-12 text-3xl font-semibold">Mentions légales</h2>
      <p className="mt-3">
        {s.name}, {s.address}. Téléphone : {s.phone}. Raison sociale, forme juridique, numéro SIRET et numéro de TVA intracommunautaire : à compléter.
        Hébergement du site : Vercel Inc., 440 N Barranca Ave #4133, Covina, CA 91723, États-Unis.
      </p>

      <h2 id="terms" className="font-display mt-12 text-3xl font-semibold">Conditions générales de vente</h2>
      <p className="mt-3">
        La commande est ferme dès qu’elle est acceptée par le restaurant. Les prix sont indiqués en euros, toutes taxes comprises. Le paiement se fait à la
        livraison ou au retrait, en espèces ou par carte bancaire. S’agissant de denrées périssables préparées à la demande, le droit de rétractation ne
        s’applique pas (article L221-28 du Code de la consommation). En cas de problème avec votre commande, contactez-nous le jour même au {s.phone}.
      </p>

      <h2 id="privacy" className="font-display mt-12 text-3xl font-semibold">Politique de confidentialité</h2>
      <p className="mt-3">
        Vos nom, téléphone, e-mail et adresse servent uniquement à préparer et livrer votre commande, conformément au RGPD. Nous n’envoyons d’offres par
        e-mail que si vous avez coché la case prévue. Vous pouvez demander l’accès à vos données ou leur suppression à tout moment en nous contactant.
      </p>

      <h2 id="cookies" className="font-display mt-12 text-3xl font-semibold">Cookies</h2>
      <p className="mt-3">
        Le site conserve votre panier dans votre navigateur pour qu’il ne se vide pas. Il n’utilise aucun cookie publicitaire ni de suivi.
      </p>
    </section>
  );
}
