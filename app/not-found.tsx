import Link from "next/link";
import { StoreShell } from "@/components/store-shell";

export default function NotFound() {
  return (
    <StoreShell>
      <main className="aurix-not-found glass" aria-labelledby="not-found-title">
        <span className="eyebrow">✦ AURIX · PAGE NOT FOUND</span>
        <div className="not-found-code" aria-hidden="true">404</div>
        <h1 id="not-found-title">This page wandered off.</h1>
        <p>The link may be outdated, the address may have changed, or this page may no longer be available. You can return to the AURIX homepage or continue browsing the store.</p>
        <div className="not-found-actions">
          <Link className="btn gold" href="/">← Return to website</Link>
          <Link className="btn" href="/shop">Explore the store</Link>
          <Link className="not-found-help" href="/contact">Need help? Contact AURIX support</Link>
        </div>
      </main>
    </StoreShell>
  );
}
