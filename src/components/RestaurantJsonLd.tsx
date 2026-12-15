import { cacheLife } from "next/cache";
import { getSiteData } from "@/lib/server/db";
import { seedSettings } from "@/lib/seed";
import { SITE_URL } from "@/lib/site-url";

const DAYS: Record<string, string> = {
  Lundi: "Monday",
  Mardi: "Tuesday",
  Mercredi: "Wednesday",
  Jeudi: "Thursday",
  Vendredi: "Friday",
  Samedi: "Saturday",
  Dimanche: "Sunday",
};

/**
 * Tells Google this is a restaurant: address, phone, opening hours and menu,
 * taken from the dashboard settings and refreshed every hour.
 */
async function restaurantData() {
  "use cache";
  cacheLife("hours");
  const s = await getSiteData()
    .then((d) => d.settings)
    .catch(() => seedSettings);
  const [street, city = ""] = s.address.split(",").map((x) => x.trim());
  const postcode = city.match(/\d{5}/)?.[0];
  return {
    "@context": "https://schema.org",
    "@type": "Restaurant",
    name: s.name,
    url: SITE_URL,
    image: `${SITE_URL}/og-watan-grill.jpg`,
    logo: `${SITE_URL}/brand/watan-grill-logo.svg`,
    telephone: s.phone || undefined,
    email: s.email || undefined,
    servesCuisine: ["Pizza", "Burgers", "Tacos", "Sandwichs", "Halal"],
    priceRange: "€",
    menu: `${SITE_URL}/menu`,
    acceptsReservations: false,
    address: {
      "@type": "PostalAddress",
      streetAddress: street,
      postalCode: postcode,
      addressLocality: city.replace(/\d{5}/, "").trim() || "Amiens",
      addressCountry: "FR",
    },
    openingHoursSpecification: s.hours
      .filter((h) => !h.closed && DAYS[h.day])
      .map((h) => ({ "@type": "OpeningHoursSpecification", dayOfWeek: DAYS[h.day], opens: h.open, closes: h.close })),
    potentialAction: {
      "@type": "OrderAction",
      target: { "@type": "EntryPoint", urlTemplate: `${SITE_URL}/menu`, inLanguage: "fr" },
      deliveryMethod: ["http://purl.org/goodrelations/v1#DeliveryModeOwnFleet", "http://purl.org/goodrelations/v1#DeliveryModePickUp"],
    },
  };
}

export default async function RestaurantJsonLd() {
  const data = await restaurantData();
  // "<" is escaped so text from the dashboard can't close the script tag.
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}
