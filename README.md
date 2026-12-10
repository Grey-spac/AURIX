# AURIX — Next.js Glassmorphism Storefront

AURIX has been migrated from the supplied static HTML/vanilla-JS project into a Next.js App Router project. The original brand assets, 30-product demo catalogue, storefront content, cart drawer, UPI/COD WhatsApp order handoff, Supabase Auth hook, and legal copy are retained.

## Run locally
- Node.js 20.9+
- `npm install`
- `npm run dev`
- Open https://aurix-space.vercel.app/

## Current commerce capabilities
- Product catalogue with category filtering and price sorting
- Browser-persisted cart with quantity changes and subtotal
- Checkout form with UPI app handoff or COD WhatsApp order request
- Supabase email/phone authentication hook (requires project configuration)
- Browser-local demo product manager

## Important production limitations
- The 30 supplied catalogue entries are sample/demo products and use generated SVG illustrations, not confirmed inventory.
- Checkout sends an order request through WhatsApp. UPI payment confirmation is manual; there is no payment gateway, server-side order database, stock reservation, tax/shipping engine, or verified payment webhook.
- Product manager writes to localStorage only; it is not a secure multi-user admin dashboard.
- Newsletter currently gives local UI confirmation only; connect a consent-aware email provider/backend to persist subscriptions.
- Supabase Auth requires a project URL and public anon/publishable key in `public/legacy/config.js`, enabled providers, and configured redirect URLs. Never add service-role keys to browser code.
- Configure the correct WhatsApp number, UPI VPAs, contact information, policies, real inventory, shipping/returns terms and production domain before launch.

## Structure
- `app/`: Next.js App Router pages and metadata
- `public/legacy/`: retained storefront runtime, CSS, brand assets and legacy config
- `LEGACY-index-reference.html`: preserved original markup source used by the Next server component

The existing project did not contain Next.js, a database schema, backend order APIs, payment gateway integration, or 3D model files. The migration intentionally preserves existing business behavior rather than fabricating those integrations.


## Privacy, consent and launch checks

- The cookie preference interface uses a conservative loading flow: configured Google Analytics, Google Tag Manager and Meta tags are not injected until the matching optional category is accepted.
- Consent notice version 3 asks visitors with older stored choices to make a fresh selection rather than silently carrying forward a previous opt-in.
- To store server-side consent receipts, apply `supabase/migrations/20261210000000_privacy_consent_records.sql` to the correct Supabase project and set `SUPABASE_SECRET_KEY` as a server-only Vercel environment variable. The receipt stores an opaque random browser reference, selected categories, notice version, action and server timestamp. It does not store IP address, user-agent, email or phone.
- If the migration or server-only key is unavailable, the browser preference still controls optional tag loading, but the server receipt is not created.
- Set `NEXT_PUBLIC_SITE_URL` to the verified canonical production domain. Preview deployments are configured as no-index and have no sitemap.
- The Vercel project named `aurix-space` was found linked to `Aurix-Space/Aurix`, not `Grey-spac/AURIX`. A preview must be explicitly deployed from this repository or the Vercel Git connection corrected by the project owner before relying on automatic Git deployments.
- Run `npm ci`, `npm run typecheck` and `npm run build` after applying the migration. Review production environment variables, Supabase RLS, vendor tags inside GTM, real inventory, delivery/return terms and the customer-rights workflow before accepting live orders.

This implementation is a technical improvement, not legal advice, a penetration test, a security audit or a certification of DPDP Act, consumer-law or Google-policy compliance. Obtain current Indian legal review and verify the operator's actual practices before making a compliance claim.
