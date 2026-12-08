import { OG_SIZE, ogCard } from "@/lib/og";
import { SITE_TAGLINE } from "@/lib/site";

export const alt = `Raff: ${SITE_TAGLINE}`;
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Image() {
  return ogCard({
    title: SITE_TAGLINE,
    subtitle: "Find your course, open what other students shared, and earn credits for your own notes.",
  });
}
