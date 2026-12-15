import Link from "next/link";
import type { Metadata } from "next";
import SiteLayout from "./(site)/layout";

export const metadata: Metadata = { title: "Page introuvable · Watan Grill", robots: { index: false } };

/** Shown for any address that doesn't exist on the site. */
export default function NotFound() {
  return (
    <SiteLayout>
      <section className="wrap flex min-h-[60vh] flex-col items-center justify-center py-20 text-center">
        <p className="font-script text-3xl text-ember">Oups…</p>
        <h1 className="font-display mt-2 text-6xl sm:text-7xl">Page introuvable</h1>
        <p className="mt-4 max-w-md text-muted">
          Cette page n’existe pas ou a été déplacée. Nos pizzas, elles, sont toujours là.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/menu" className="btn btn-primary">Voir la carte</Link>
          <Link href="/" className="btn btn-ghost">Retour à l’accueil</Link>
        </div>
      </section>
    </SiteLayout>
  );
}
