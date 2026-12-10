import type { Metadata } from "next";
import { createClient } from "@supabase/supabase-js";
import { StoreShell } from "@/components/store-shell";
import { ProductDetail } from "@/components/product-detail";

const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://aurix-space-aurix25.vercel.app").replace(/\/+$/, "");

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const fallbackName = slug.replace(/-/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
  const title = fallbackName + " | AURIX";
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!url || !key) {
    return {
      title,
      description: "Review product information, price and availability at AURIX.",
      alternates: { canonical: "/product/" + encodeURIComponent(slug) },
    };
  }

  try {
    const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data } = await db
      .from("products")
      .select("name,short_description,description,images")
      .eq("slug", slug)
      .eq("status", "active")
      .eq("is_visible", true)
      .is("archived_at", null)
      .maybeSingle();

    const productName = data?.name || fallbackName;
    const rawDescription = data?.short_description || data?.description || "Review product information, price and availability at AURIX.";
    const description = String(rawDescription).replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim().slice(0, 160);
    const firstImage = Array.isArray(data?.images)
      ? data.images.map((item: any) => typeof item === "string" ? item : item?.url || item?.image_url || item?.src).find((item: unknown) => typeof item === "string" && /^(https:\/\/|\/)/.test(item))
      : undefined;

    return {
      title: productName + " | AURIX",
      description,
      alternates: { canonical: "/product/" + encodeURIComponent(slug) },
      openGraph: {
        title: productName + " | AURIX",
        description,
        url: siteUrl + "/product/" + encodeURIComponent(slug),
        type: "website",
        ...(firstImage ? { images: [{ url: firstImage }] } : {}),
      },
    };
  } catch {
    return {
      title,
      description: "Review product information, price and availability at AURIX.",
      alternates: { canonical: "/product/" + encodeURIComponent(slug) },
    };
  }
}

export default function ProductPage() {
  return <StoreShell><ProductDetail /></StoreShell>;
}
