/** Normalize product and brand image references for the storefront. */
export function resolveImageSrc(value: unknown, fallback = "/legacy/assets/aurix-icon.png"): string {
  const candidate =
    typeof value === "string"
      ? value
      : value && typeof value === "object"
        ? String((value as { url?: unknown; image_url?: unknown; src?: unknown }).url ??
          (value as { image_url?: unknown }).image_url ??
          (value as { src?: unknown }).src ??
          "")
        : "";
  const src = candidate.trim();
  if (!src) return fallback;
  if (/^(https?:|data:image\/|blob:)/i.test(src)) return src;
  if (src.startsWith("//")) return "https:" + src;
  if (src.startsWith("images.unsplash.com/")) return "https://" + src;
  if (/^photo-[\w-]+(?:\?|$)/.test(src)) {
    return "https://images.unsplash.com/" + src + (src.includes("?") ? "&" : "?") + "auto=format&fit=crop&w=900&q=85";
  }
  return src.startsWith("/") ? src : "/" + src.replace(/^\.\//, "");
}

export const AURIX_LOGO_SRC = "/legacy/assets/aurix-logo.png";
export const AURIX_ICON_SRC = "/legacy/assets/aurix-icon.png";
