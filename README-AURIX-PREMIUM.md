# AURIX Premium Glassmorphism Storefront

This is an updated Next.js 15 / React 19 starter using the supplied AURIX logo, icon and visual reference. The visual direction is pearl white, champagne gold and translucent glass.

## Start locally
- Node.js 20.9+
- `npm install`
- Copy `.env.example` to `.env.local`
- Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- `npm run dev`

## Implemented in this build
- Responsive pearl/champagne glass storefront, header, navigation, category area, product catalogue, promotional sections and footer.
- Exact supplied AURIX wordmark and emblem assets.
- Light and dark theme preference saved in local storage.
- 30 clearly labelled starter catalogue items; replace demo prices, images, stock and descriptions with real product data before selling.
- Individual `/product/[slug]` pages. The route queries active products and variants from Supabase when configured, and falls back to the starter catalogue when no matching live record exists.
- Guest cart stored in local storage, quantity editing, removal and cart badge updates.
- Four-step checkout collecting customer name, email, phone, Indian PIN code and complete delivery address.
- Server-side transactional order creation RPC that rechecks live Supabase prices and stock, reserves inventory, creates order items and allocates yearly invoice/receipt numbers.
- Print-ready non-GST order receipt with supplied AURIX logo and seller contact details.
- Wishlist saved in local storage.
- Contact information, two WhatsApp links, email and Instagram.
- Shared glass page shell, starter legal copy and contact page.
- SQL schema plus additional content/support/marketing migration files.

## Supabase setup
1. Review `supabase/schema.sql` and the migrations under `supabase/migrations`.
2. Apply the base schema and then migrations in timestamp order in a development Supabase project.
3. Apply migrations in timestamp order, including the invoice-numbering and atomic-order-creation migrations. Configure Auth, Storage buckets and storage policies separately.
4. Set `SUPABASE_SECRET_KEY` in `.env.local` for server-side order creation only. If a secret key was ever pasted into a chat, rotate it in Supabase before using it.
5. The browser uses only the Supabase publishable key. Never put a secret/service-role key in a `NEXT_PUBLIC_` variable or browser code.
6. Assign administrator permissions only through trusted server-side `app_metadata` after verifying identity and access.

## Not yet production-ready
- The 30 starter catalogue products are demo data, not verified live inventory.
- Homepage catalogue cards still need to be wired to live Supabase queries.
- Cart is currently guest/local-storage based; authenticated cart merge and server-side order creation need to be completed.
- Online payment gateway and webhooks are not configured. The checkout currently submits a Cash on Delivery request only; the seller must confirm COD serviceability and the order.
- Delivery charges and ETA are not calculated by a carrier integration yet.
- Customer account operations, coupon validation, newsletter persistence and full admin CRUD need further implementation and end-to-end testing.
- No payment method is advertised as active by default.
- Legal policy text is starter copy and must be reviewed for actual business practices and applicable law.

Do not accept live payments or orders until the server-side order, stock and payment workflows have been completed and tested.
