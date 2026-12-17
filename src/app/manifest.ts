import type { MetadataRoute } from "next";

/** Lets customers add Watan Grill to their phone's home screen like an app. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Watan Grill · Commande en ligne",
    short_name: "Watan Grill",
    description: "Pizzas, burgers, tacos et sandwichs à Amiens. Livraison gratuite, 7j/7.",
    lang: "fr",
    start_url: "/menu?source=app",
    scope: "/",
    display: "standalone",
    background_color: "#fbf7f2",
    theme_color: "#ca0e04",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "La carte", url: "/menu", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Mes commandes", url: "/compte", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
    ],
  };
}
