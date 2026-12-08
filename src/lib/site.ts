/** Public origin of the site, for canonical URLs, Open Graph and the sitemap. */
export function siteUrl() {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "");
  if (explicit) return explicit;
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (vercel) return `https://${vercel}`;
  return "http://localhost:3000";
}

export const SITE_NAME = "Raff";
export const SITE_TAGLINE = "Notes, study guides and worked examples for every UDST course";
export const SITE_DESCRIPTION =
  "Student-made notes, study guides and worked examples for UDST courses, filed by course code. Share your own and earn credits.";
