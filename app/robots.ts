import type { MetadataRoute } from "next";

const configuredSiteUrl = process.env.NEXT_PUBLIC_SITE_URL || process.env.VERCEL_PROJECT_PRODUCTION_URL || "https://aurix-space-aurix25.vercel.app";
const siteUrl = (configuredSiteUrl.startsWith("http") ? configuredSiteUrl : `https://${configuredSiteUrl}`).replace(/\/$/, "");

export default function robots(): MetadataRoute.Robots {
  if (process.env.VERCEL_ENV === "preview") {
    return { rules: [{ userAgent: "*", disallow: "/" }], host: siteUrl };
  }

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/api/", "/admin/", "/account/", "/auth/", "/callback",
          "/cart", "/checkout", "/invoice/", "/search", "/wishlist",
          "/login", "/register", "/forgot-password", "/reset-password", "/thank-you",
        ],
      },
      { userAgent: "GPTBot", disallow: ["/admin/", "/account/", "/api/"] },
    ],
    sitemap: siteUrl + "/sitemap.xml",
    host: siteUrl,
  };
}
