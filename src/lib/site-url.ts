/** Public address of the site, for links Google and social apps read. Set NEXT_PUBLIC_SITE_URL once the restaurant has its own domain. */
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "https://shanwari-menu.vercel.app")
).replace(/\/$/, "");
