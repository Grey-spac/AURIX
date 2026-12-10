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
