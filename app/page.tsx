import type { Metadata } from "next";
import { StoreShell } from "@/components/store-shell";

export const metadata: Metadata = {
  title: "Everyday Shopping, Thoughtfully Curated",
  description: "Explore AURIX collections across fashion, electronics, home, kitchen and lifestyle. Check product information and order details before checkout.",
  alternates: { canonical: "/" },
};

export default function HomePage() {
  return <StoreShell />;
}
