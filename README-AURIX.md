# AURIX — Liquid Glass Storefront

Next.js 15 / React 19 storefront foundation with a premium dark liquid-glass visual system and the supplied AURIX brand mark.

## Run locally
1. Use Node.js 20.9 or newer.
2. Run `npm install`.
3. Copy `.env.example` to `.env.local`.
4. Add your Supabase project URL and publishable key. Never expose a secret/service-role key in browser code or `NEXT_PUBLIC_` variables.
5. Run `npm run dev` and open http://localhost:3000.

## Included
- React-rendered responsive storefront homepage (legacy static HTML is no longer the homepage)
- Discovery, product, category, account, checkout, support, legal and admin route framework
- Store shell, product cards, search entry point and local UI state for cart/wishlist
- Supabase browser client configuration and starter SQL schema
- Layered translucent glass surfaces, reflective edges, blur/saturation, gold lighting and hover depth

## Production work still required
- Replace sample products, ratings and product photography with the real catalogue and licensed assets.
- Connect authentication, persistent carts, checkout, payment provider, orders, email and shipping services.
- Apply and test Supabase Row Level Security for every exposed table.
- Enforce admin roles on the server; client-only visibility is not authorization.
- Replace draft legal policy copy with store-specific, legally reviewed text.
- Configure tax, delivery, refund and payment settings.
- Run `npm run typecheck` and `npm run build` before deployment.

The project does not represent payment processing, shipping fulfilment, admin authorization or external notifications as live until their providers and credentials are configured.
