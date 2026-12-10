import type { MetadataRoute } from "next";
import { createClient } from "@supabase/supabase-js";
import { navGroups } from "@/lib/pages";

export const revalidate = 3600;

const configuredSiteUrl = process.env.NEXT_PUBLIC_SITE_URL || process.env.VERCEL_PROJECT_PRODUCTION_URL || "https://aurix-space-aurix25.vercel.app";
const siteUrl = (configuredSiteUrl.startsWith("http") ? configuredSiteUrl : `https://${configuredSiteUrl}`).replace(/\/$/, "");
const isValidSlug = (slug: unknown): slug is string => typeof slug === "string" && /^[a-z0-9]+(?:-[a-z0-9]+)*$/i.test(slug);
const blocked = ["/api", "/admin", "/account", "/auth", "/callback", "/cart", "/checkout", "/invoice", "/search"];

function isPublicPath(path: string) {
  return path.startsWith("/") && !path.startsWith("//") &&
    !blocked.some((prefix) => path === prefix || path.startsWith(prefix + "/"));
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (process.env.VERCEL_ENV === "preview") return [];
  const now = new Date();
  const urls = new Map<string, MetadataRoute.Sitemap[number]>();
  const add = (path: string, priority = 0.6, changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"] = "weekly") => {
    if (!isPublicPath(path)) return;
    urls.set(path, { url: siteUrl + path, lastModified: now, changeFrequency, priority });
  };

  add("/", 1, "daily");
  add("/shop", 0.9, "daily");
  add("/products", 0.8, "daily");
  add("/categories", 0.8, "weekly");
  add("/new-arrivals", 0.8, "daily");
  add("/best-sellers", 0.8, "daily");
  add("/deals", 0.8, "daily");
  add("/brands", 0.7, "weekly");
  for (const group of navGroups) for (const link of group.links) add(link[1], 0.6, "weekly");
  for (const path of ["/about", "/contact", "/privacy-policy", "/cookie-policy", "/grievance-redressal", "/terms-and-conditions", "/return-refund-policy", "/shipping-policy", "/faq"]) add(path, 0.3, "monthly");

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (url && key) {
    const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
    const [products, categories, pages] = await Promise.all([
      db.from("products").select("slug,updated_at").eq("status", "active").eq("is_visible", true).is("archived_at", null).limit(5000),
      db.from("categories").select("slug,created_at").eq("is_active", true).limit(1000),
      db.from("custom_pages").select("slug,updated_at").eq("status", "published").limit(1000),
    ]);
    for (const item of products.data || []) if (isValidSlug(item.slug)) urls.set("/product/" + item.slug, { url: siteUrl + "/product/" + item.slug, lastModified: item.updated_at ? new Date(item.updated_at) : now, changeFrequency: "weekly", priority: 0.8 });
    for (const item of categories.data || []) if (isValidSlug(item.slug)) urls.set("/category/" + item.slug, { url: siteUrl + "/category/" + item.slug, lastModified: item.created_at ? new Date(item.created_at) : now, changeFrequency: "weekly", priority: 0.7 });
    for (const item of pages.data || []) if (isValidSlug(item.slug)) add("/" + item.slug, 0.5, "monthly");
  }

  return [...urls.values()];
}
