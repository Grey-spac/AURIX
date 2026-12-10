import type { Metadata } from "next";
import Script from "next/script";
import { MarketingRuntime } from "@/components/marketing-runtime";
import { getPublicMarketingRuntime } from "@/lib/marketing-runtime";
import { PWARegister } from "@/components/pwa-register";
import "./globals.css";

const configuredSiteUrl = process.env.NEXT_PUBLIC_SITE_URL || process.env.VERCEL_PROJECT_PRODUCTION_URL || "https://aurix-space-aurix25.vercel.app";
const siteUrl = (configuredSiteUrl.startsWith("http") ? configuredSiteUrl : `https://${configuredSiteUrl}`).replace(/\/$/, "");
const isPreview = process.env.VERCEL_ENV === "preview";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
 metadataBase: new URL(siteUrl),
 robots: isPreview ? { index: false, follow: false } : { index: true, follow: true },
 title: {default:"AURIX — Thoughtful finds for everyday",template:"%s | AURIX"},
 description:"Discover AURIX — a considered edit of fashion, technology, home and everyday essentials.",
 applicationName:"AURIX", manifest:"/manifest.webmanifest", appleWebApp:{capable:true,title:"AURIX",statusBarStyle:"default"}, icons:{icon:"/brand/aurix-favicon.png",apple:"/brand/aurix-icon.png"},
 openGraph:{title:"AURIX — Thoughtful finds for everyday",description:"Explore live products, current product information and customer support from AURIX.",siteName:"AURIX",type:"website"}
};


export default async function RootLayout({children}:{children:React.ReactNode}){
 const marketing = await getPublicMarketingRuntime();
 return <html lang="en" data-theme="light"><head>
  <Script id="aurix-consent-defaults" strategy="beforeInteractive">
    {`window.dataLayer = window.dataLayer || [];
window.gtag = window.gtag || function (...args) { window.dataLayer.push(args); };
window.gtag("consent", "default", {
  analytics_storage: "denied",
  ad_storage: "denied",
  ad_user_data: "denied",
  ad_personalization: "denied",
  functionality_storage: "granted",
  security_storage: "granted"
});`}
  </Script>
  {marketing.verificationTags.map((tag,index)=><meta key={tag.name+"-"+index} name={tag.name} content={tag.content}/>)}
 </head><body>
  <MarketingRuntime config={marketing}/>
  <PWARegister />
  {children}
 </body></html>;
}
