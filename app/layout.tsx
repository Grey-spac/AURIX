import type { Metadata } from "next";
import { MarketingRuntime } from "@/components/marketing-runtime";
import { getPublicMarketingRuntime } from "@/lib/marketing-runtime";
import { PWARegister } from "@/components/pwa-register";
import "./globals.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
 metadataBase: process.env.NEXT_PUBLIC_SITE_URL ? new URL(process.env.NEXT_PUBLIC_SITE_URL) : undefined,
 title: {default:"AURIX — Thoughtful finds for everyday",template:"%s | AURIX"},
 description:"Discover AURIX — a considered edit of fashion, technology, home and everyday essentials.",
 applicationName:"AURIX", manifest:"/manifest.webmanifest", appleWebApp:{capable:true,title:"AURIX",statusBarStyle:"default"}, icons:{icon:"/brand/aurix-favicon.png",apple:"/brand/aurix-icon.png"},
 openGraph:{title:"AURIX — Thoughtful finds for everyday",description:"Make space for the extraordinary.",type:"website"}
};


export default async function RootLayout({children}:{children:React.ReactNode}){
 const marketing = await getPublicMarketingRuntime();
 return <html lang="en" data-theme="light"><head>
  {marketing.verificationTags.map((tag,index)=><meta key={tag.name+"-"+index} name={tag.name} content={tag.content}/>)}
 </head><body>
  <MarketingRuntime config={marketing}/>
  <PWARegister />
  {children}
 </body></html>;
}
