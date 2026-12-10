import type { MetadataRoute } from "next";

const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://aurix-space-aurix25.vercel.app").replace(/\/+$/, "");

export default function robots(): MetadataRoute.Robots {
  if (process.env.VERCEL_ENV !== "production") {
    return { rules: [{ userAgent: "*", disallow: "/" }] };
  }

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/api/", "/admin/", "/account/", "/auth/", "/callback", "/cart", "/checkout", "/invoice/", "/search"],
      },
      { userAgent: "GPTBot", disallow: ["/admin/", "/account/", "/api/"] },
    ],
    sitemap: siteUrl + "/sitemap.xml",
    host: siteUrl,
  };
}
