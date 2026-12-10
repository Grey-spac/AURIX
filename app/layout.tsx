import type { Metadata } from "next";
import { MarketingRuntime } from "@/components/marketing-runtime";
import { getPublicMarketingRuntime } from "@/lib/marketing-runtime";
import { PWARegister } from "@/components/pwa-register";
import "./globals.css";

export const dynamic = "force-dynamic";

const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://aurix-space-aurix25.vercel.app").replace(/\/+$/, "");
const isProductionDeployment = process.env.VERCEL_ENV === "production";
const structuredData = JSON.stringify([
  { "@context": "https://schema.org", "@type": "Organization", name: "AURIX", url: siteUrl, logo: siteUrl + "/brand/aurix-logo.png" },
  { "@context": "https://schema.org", "@type": "WebSite", name: "AURIX", url: siteUrl, inLanguage: "en-IN" },
]).replace(/</g, "\\u003c");

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: "AURIX | Thoughtful Finds for Everyday", template: "%s | AURIX" },
  description: "Discover everyday products across fashion, electronics, home, kitchen and lifestyle at AURIX. Review product details, availability and delivery information before ordering.",
  applicationName: "AURIX",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "AURIX", statusBarStyle: "default" },
  icons: {
    icon: [{ url: "/brand/aurix-favicon.png?v=20261210", type: "image/png", sizes: "512x512" }, { url: "/favicon.svg", type: "image/svg+xml" }],
    shortcut: "/brand/aurix-favicon.png?v=20261210",
    apple: [{ url: "/brand/aurix-icon.png?v=20261210", sizes: "512x512", type: "image/png" }],
  },
  openGraph: {
    title: "AURIX | Thoughtful Finds for Everyday",
    description: "Explore everyday finds across fashion, electronics, home, kitchen and lifestyle.",
    url: siteUrl,
    siteName: "AURIX",
    locale: "en_IN",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "AURIX | Thoughtful Finds for Everyday",
    description: "Explore everyday finds across fashion, electronics, home, kitchen and lifestyle.",
  },
  robots: isProductionDeployment
    ? { index: true, follow: true }
    : { index: false, follow: false, googleBot: { index: false, follow: false } },
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const marketing = await getPublicMarketingRuntime();
  return (
    <html lang="en-IN" data-theme="light">
      <head>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: structuredData }} />
        {marketing.verificationTags.map((tag, index) => (
          <meta key={tag.name + "-" + index} name={tag.name} content={tag.content} />
        ))}
      </head>
      <body>
        <MarketingRuntime config={marketing} />
        <PWARegister />
        {children}
      </body>
    </html>
  );
}
