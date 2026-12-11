import type { Metadata, Viewport } from "next";
import { Bebas_Neue, Poppins, Caveat } from "next/font/google";
import "./globals.css";
import Providers from "@/components/Providers";

const display = Bebas_Neue({ variable: "--font-display", subsets: ["latin"], weight: "400" });
const body = Poppins({ variable: "--font-body", subsets: ["latin"], weight: ["400", "500", "600", "700"] });
const script = Caveat({ variable: "--font-script", subsets: ["latin"], weight: ["600", "700"] });

export const metadata: Metadata = {
  title: "Ember & Oak · Pizza, burgers and bowls in Manchester",
  description:
    "Order stone-baked pizza, smashed burgers and fresh bowls for delivery across central Manchester or collection from the Northern Quarter.",
  openGraph: {
    title: "Ember & Oak · Order online",
    description: "Stone-baked pizza and smashed burgers, delivered across central Manchester.",
    locale: "en_GB",
    type: "website",
  },
};

export const viewport: Viewport = { themeColor: "#ee7d12" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-GB" className={`${display.variable} ${body.variable} ${script.variable}`}>
      <body className="min-h-screen">
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-ink focus:px-4 focus:py-2 focus:text-white">
          Skip to content
        </a>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
