import type { Metadata } from "next";
import { createClient } from "@supabase/supabase-js";
import { StoreShell } from "@/components/store-shell";
import { ProductDetail } from "@/components/product-detail";

const configuredSiteUrl = process.env.NEXT_PUBLIC_SITE_URL || process.env.VERCEL_PROJECT_PRODUCTION_URL || "https://aurix-space-aurix25.vercel.app";
const siteUrl = (configuredSiteUrl.startsWith("http") ? configuredSiteUrl : `https://${configuredSiteUrl}`).replace(/\/$/, "");

function plainText(value: unknown) {
  return String(value || "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const fallbackTitle = slug.replace(/-/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
  let product: any = null;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (url && key && /^[a-z0-9]+(?:-[a-z0-9]+)*$/i.test(slug)) {
    try {
      const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
      const { data } = await db.from("products")
        .select("name,short_description,description,images")
        .eq("slug", slug)
        .eq("status", "active")
        .eq("is_visible", true)
        .is("archived_at", null)
        .maybeSingle();
      product = data;
    } catch {
      // Fall back to the route name if the public catalogue is unavailable.
    }
  }

  const title = plainText(product?.name) || fallbackTitle;
  const description = (plainText(product?.short_description || product?.description) ||
    "View verified product information and current availability from the AURIX catalogue.").slice(0, 160);
  const firstImage = Array.isArray(product?.images) && product.images.length
    ? (typeof product.images[0] === "string" ? product.images[0] : product.images[0]?.url || product.images[0]?.image_url)
    : null;
  const imageUrl = typeof firstImage === "string"
    ? (firstImage.startsWith("/") ? siteUrl + firstImage : /^https?:\/\//i.test(firstImage) ? firstImage : undefined)
    : undefined;

  return {
    title: `${title} | AURIX`,
    description,
    alternates: { canonical: `/product/${encodeURIComponent(slug)}` },
    openGraph: {
      title: `${title} | AURIX`,
      description,
      type: "website",
      ...(imageUrl ? { images: [imageUrl] } : {}),
    },
    twitter: {
      card: imageUrl ? "summary_large_image" : "summary",
      title: `${title} | AURIX`,
      description,
      ...(imageUrl ? { images: [imageUrl] } : {}),
    },
  };
}

export default function ProductPage() {
  return <StoreShell><ProductDetail /></StoreShell>;
}
