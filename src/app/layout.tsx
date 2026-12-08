import type { Metadata, Viewport } from "next";
import Brand from "@/components/Brand";
import ThemeToggle, { themeInitScript } from "@/components/ThemeToggle";
import SideNav from "@/app/_components/SideNav";
import MobileHeader from "@/app/_components/MobileHeader";
import SiteFooter from "@/app/_components/SiteFooter";
import { Analytics } from "@vercel/analytics/next";
import { SITE_DESCRIPTION, SITE_NAME, SITE_TAGLINE, siteUrl } from "@/lib/site";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: `${SITE_NAME}: ${SITE_TAGLINE}`, template: `%s · ${SITE_NAME}` },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    locale: "en_QA",
    title: `${SITE_NAME}: ${SITE_TAGLINE}`,
    description: SITE_DESCRIPTION,
    url: "/",
  },
  twitter: { card: "summary_large_image" },
  appleWebApp: { title: SITE_NAME, capable: true, statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f2f2f7" },
    { media: "(prefers-color-scheme: dark)", color: "#000000" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-screen overflow-x-hidden">
        {/* Brand wash: soft pastel gradient behind the glass */}
        <div aria-hidden className="brand-wash pointer-events-none fixed inset-0 -z-10" />

        <div className="flex min-h-screen">
          {/* Desktop sidebar: floating frosted glass */}
          <aside className="glass sticky top-3 m-3 hidden h-[calc(100vh-1.5rem)] w-64 shrink-0 flex-col rounded-[24px] shadow-[0_8px_30px_rgba(0,0,0,0.06)] md:flex">
            <div className="flex h-16 items-center justify-between px-5">
              <Brand />
              <ThemeToggle />
            </div>
            <SideNav />
          </aside>

          <div className="min-w-0 flex-1">
            <MobileHeader />
            {children}
            <SiteFooter />
          </div>
        </div>
        {/* Vercel Web Analytics: cookie-free page view counts. No other trackers. */}
        <Analytics />
      </body>
    </html>
  );
}
