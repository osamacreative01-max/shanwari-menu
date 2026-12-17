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
        {s.name}, {s.address}. Téléphone : {s.phone}. Raison sociale : {s.legalName || "à compléter"}. SIRET : {s.siret || "à compléter"}. TVA intracommunautaire : {s.vatNumber || "à compléter"}.
        Hébergement du site : Vercel Inc., 440 N Barranca Ave #4133, Covina, CA 91723, États-Unis.
      </p>

      <h2 id="terms" className="font-display mt-12 text-3xl font-semibold">Conditions générales de vente</h2>
      <p className="mt-3">
        La commande est ferme dès qu’elle est acceptée par le restaurant. Les prix sont indiqués en euros, toutes taxes comprises. Le paiement se fait à la
        livraison ou au retrait, en espèces ou par carte bancaire. S’agissant de denrées périssables préparées à la demande, le droit de rétractation ne
        s’applique pas (article L221-28 du Code de la consommation). En cas de problème avec votre commande, contactez-nous le jour même au {s.phone}.
      </p>

      <h2 id="privacy" className="font-display mt-12 text-3xl font-semibold">Politique de confidentialité</h2>
      <h3 className="mt-6 font-bold">Données collectées</h3>
      <ul className="mt-2 list-disc space-y-1 pl-6">
        <li>Pour une commande : nom, téléphone, e-mail (facultatif), adresse de livraison, contenu de la commande et éventuelle note sur les allergies.</li>
        <li>Si vous créez un compte : e-mail, nom et, si vous vous connectez avec Google, les informations de profil transmises par Google.</li>
        <li>Si vous laissez un avis : votre note et votre commentaire.</li>
      </ul>
      <h3 className="mt-6 font-bold">Pourquoi</h3>
      <p className="mt-2">
        Préparer, livrer et suivre votre commande, vous contacter en cas de problème, afficher l’historique de vos commandes dans votre compte et
        améliorer notre service grâce aux avis (base légale : exécution de la commande). Pour bloquer les fausses commandes en série, nous gardons aussi une empreinte chiffrée de votre adresse réseau, qui ne permet pas de retrouver l’adresse elle-même (base légale : intérêt légitime). Les offres par e-mail ne sont envoyées qu’avec votre accord,
        donné en cochant la case prévue, et chaque e-mail permet de se désinscrire (base légale : consentement).
      </p>
      <h3 className="mt-6 font-bold">Qui y a accès</h3>
      <p className="mt-2">
        Uniquement l’équipe du restaurant. Vos données ne sont jamais vendues. Le site s’appuie sur des prestataires techniques : Vercel (hébergement du
        site), Supabase (base de données, serveurs à Londres) et Clerk (connexion au compte client). Vercel et Clerk sont situés aux États-Unis ; les
        transferts sont encadrés par les clauses contractuelles types de la Commission européenne.
      </p>
      <h3 className="mt-6 font-bold">Durée de conservation</h3>
      <p className="mt-2">
        Les données de commande sont conservées 3 ans après votre dernière commande, puis supprimées, sauf les informations que la loi nous oblige à
        garder pour la comptabilité (10 ans). Votre compte est conservé tant que vous ne le supprimez pas.
      </p>
      <h3 className="mt-6 font-bold">Vos droits</h3>
      <p className="mt-2">
        Vous pouvez accéder à vos données, les corriger, les faire supprimer, vous opposer à leur utilisation ou retirer votre accord pour les offres à
        tout moment, en nous contactant au {s.phone}{s.email ? <> ou à {s.email}</> : null}. Si vous estimez que vos droits ne sont pas respectés, vous
        pouvez saisir la CNIL (www.cnil.fr).
      </p>

      <h2 id="cookies" className="font-display mt-12 text-3xl font-semibold">Cookies</h2>
      <p className="mt-3">
        Le site n’utilise aucun cookie publicitaire ni de mesure d’audience, il n’y a donc rien à accepter. Il utilise seulement ce qui est nécessaire
        à son fonctionnement :
      </p>
      <ul className="mt-2 list-disc space-y-1 pl-6">
        <li>votre panier, gardé dans votre navigateur pour qu’il ne se vide pas ;</li>
        <li>des cookies de connexion (Clerk), uniquement si vous vous connectez à votre compte, pour vous garder connecté.</li>
      </ul>
    </section>
  );
}
