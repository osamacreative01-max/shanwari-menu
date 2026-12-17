import { Suspense } from "react";
import type { Metadata, Viewport } from "next";
import { Archivo_Black, Bebas_Neue, Caveat, Playfair_Display, Poppins } from "next/font/google";
import "./globals.css";
import Providers from "@/components/Providers";
import AuthProvider from "@/components/AuthProvider";
import RestaurantJsonLd from "@/components/RestaurantJsonLd";
import { SITE_URL } from "@/lib/site-url";

const display = Bebas_Neue({ variable: "--font-display", subsets: ["latin"], weight: "400" });
const body = Poppins({ variable: "--font-body", subsets: ["latin"], weight: ["400", "500", "600", "700"] });
const script = Caveat({ variable: "--font-script", subsets: ["latin"], weight: ["600", "700"] });
const logo = Archivo_Black({ variable: "--font-logo", subsets: ["latin"], weight: "400" });
const logoSerif = Playfair_Display({ variable: "--font-logo-serif", subsets: ["latin"], weight: ["400"] });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Watan Grill · Pizzas, burgers, tacos et sandwichs à Amiens",
  description:
    "Commandez vos pizzas, burgers, tacos et sandwichs chez Watan Grill, 41 rue Frédéric Petit à Amiens. Livraison gratuite à Amiens, 7 jours sur 7, ou à emporter.",
  icons: { icon: "/brand/watan-grill-logo.svg", apple: "/icons/apple-touch-icon.png" },
  appleWebApp: { capable: true, title: "Watan Grill", statusBarStyle: "default" },
  openGraph: {
    title: "Watan Grill · Commande en ligne",
    description: "Pizzas, burgers, tacos et sandwichs. Livraison gratuite à Amiens, 7j/7.",
    locale: "fr_FR",
    type: "website",
    siteName: "Watan Grill",
    images: [{ url: "/og-watan-grill.jpg", width: 1200, height: 630, alt: "Watan Grill · Pizzas, burgers, tacos et sandwichs à Amiens" }],
  },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#ca0e04" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className={`${display.variable} ${body.variable} ${script.variable} ${logo.variable} ${logoSerif.variable}`}>
      <body className="min-h-screen">
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-ink focus:px-4 focus:py-2 focus:text-white">
          Aller au contenu
        </a>
        <AuthProvider>
          <Providers>{children}</Providers>
        </AuthProvider>
        <Suspense fallback={null}>
          <RestaurantJsonLd />
        </Suspense>
      </body>
    </html>
  );
}
