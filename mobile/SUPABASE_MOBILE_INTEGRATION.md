# AURIX Native App — Supabase Integration Map

Last reviewed: 2026-11-12
Project ref: `twjxjczgdyqstlxhuwsr`
Region: `ap-south-1` (Mumbai)
Database: PostgreSQL 17
Status: Active / healthy

This document records a read-only inspection of the live Supabase schema, RLS policies, advisor findings, and the existing Next.js API contracts. It does not modify the database.

## 1. Existing commerce data

| Area | Current rows | Mobile app use |
|---|---:|---|
| products | 60 | Catalogue, product details, stock state, price, media |
| categories | 8 | Shop category navigation |
| product_variants | 0 | Variant selector can be supported by schema, but there are no variant records yet |
| customers | 3 | Customer identity mapping to Supabase Auth |
| profiles | 4 | Customer profile |
| customer_addresses | 2 | Saved delivery addresses |
| orders | 4 | Order history and status |
| order_items | 4 | Order detail line items |
| wishlist_items | 1 | User-specific saved products |
| customer_notifications | 5 | Order and account notifications |
| invoices | 2 | Invoice history / future invoice viewer |
| product_reviews | 0 | Reviews feature (currently no review rows) |
| coupons | 0 | Coupon infrastructure exists, no coupon records currently |
| shipping_zones | 0 | Shipping rules table exists, currently no configured zones |
| brands | 0 | Brand directory table exists, currently empty |

The product table includes: `slug`, `price`, `compare_at_price`, `images`, `attributes`, `tags`, `is_new`, `is_featured`, `is_best_seller`, `is_trending`, `is_visible`, `availability_status`, `sale_starts_at`, `sale_ends_at`, `stock_quantity`, and `reserved_stock`.

Observed current product state: 60 products, all 60 active/visible and marked available in the read-only summary. This is a point-in-time snapshot, not a guarantee of live stock at checkout.

## 2. Existing server API contracts (preferred mobile integration)

The Next.js backend already provides these routes:

| Route | Method | Purpose | Auth |
|---|---|---|---|
| `/api/catalog` | GET | Products, categories, search, sort, new arrivals, best sellers, trending, deals | Public catalogue |
| `/api/account` | GET / PUT | Current profile, customer mapping, addresses summary, profile update | Supabase access token |
| `/api/account/wishlist` | GET / POST / DELETE | User-specific wishlist | Supabase access token |
| `/api/account/orders` | GET | Customer's latest orders | Supabase access token |
| `/api/account/addresses` | GET / POST / PUT / DELETE | Saved delivery addresses | Supabase access token |
| `/api/account/notifications` | GET / PATCH | Notifications and mark-read | Supabase access token |
| `/api/orders` | POST | Secure order creation | Supabase access token |

Mobile calls should use `https://aurix-space.vercel.app` as the API base URL. Private routes require:
`Authorization: Bearer <Supabase access_token>`

Responses are JSON. Private endpoints set `Cache-Control: private, no-store`.

### Catalogue parameters

`/api/catalog` supports:
- `mode=all|products|categories|new-arrivals|best-sellers|trending|deals|brands`
- `q=<search>`
- `sort=newest|price-asc|price-desc|name|popular`
- `category=<category-slug>`
- `brand=<brand-slug>`
- `page=<number>&limit=<1..48>`

Response includes `products`, `categories`, `subcategories`, `brands`, pagination fields and total count. Product API fields currently include `id,name,slug,short_description,description,price,compare_at_price,stock_quantity,availability_status,images,created_at,is_new,is_featured,is_best_seller,is_trending,is_visible,status,sku,category_id`.

### Wishlist

- GET returns `{ items: [{ product_id, created_at, product }] }`
- POST accepts `{ product_id }` or `{ slug }`
- DELETE accepts `{ product_id }` or `{ slug }`
- Wishlist table RLS policies restrict select/insert/delete to `auth.uid() = user_id`.

### Orders

- GET returns `{ orders: [...] }` with order number, invoice number, status, payment status, total and creation date.
- POST accepts `customer`, `address`, `items` (slug, quantity, optional variant_id), optional `notes`, optional `coupon_code`.
- Backend verifies the Supabase token, checks product visibility/availability, and calls `create_store_order` to calculate and create the order. The app must not calculate authoritative prices or write order rows directly.
- Current POST validation requires customer name/email/phone and a delivery address including line1, city, state and six-digit postal code. Email is taken from the authenticated user by the backend.

### Addresses and notifications

Address APIs call the existing `save_customer_address` and `delete_customer_address` database functions and bind changes to the authenticated user. Notifications GET returns the user's notifications and unread count; PATCH marks one notification or all notifications read.

## 3. Authentication and security design for Android

1. Use Supabase Auth sign-in/sign-up to obtain an access token and refresh token.
2. Store session material using Android Keystore-backed encrypted storage; do not store passwords.
3. Send only the access token to the Vercel private API routes listed above.
4. Refresh expired sessions through Supabase Auth, then retry a private API call once after a 401.
5. Never bundle `SUPABASE_SECRET_KEY`, service-role keys, database passwords, or admin credentials in the APK.
6. Do not make direct privileged writes from the app to `orders`, `payments`, `invoices`, inventory, customer addresses, or admin tables.
7. Cart may remain device-local until checkout. Send product slugs, quantities and optional variant IDs; backend must revalidate price and stock.
8. Wishlist should be account-synced via the existing API; local-only wishlist can be used only as a signed-out convenience cache.

## 4. RLS and advisor findings

All inspected public tables have RLS enabled. The security advisor reported 10 tables with RLS enabled but no policies:
- `coupon_redemptions`
- `customer_location_shares`
- `inventory_movements`
- `invoice_counters`
- `marketing_integration_secrets`
- `marketing_verification_tags`
- `payments`
- `product_reviews`
- `tracking_event_logs`
- `tracking_event_settings`

These tables should not be accessed directly by the mobile app. Keep them behind appropriately authenticated server routes or add narrowly scoped policies only after the intended access model is reviewed. In particular, secrets, payments, invoice counters and tracking configuration must remain server/admin-only.

Other advisor finding: Supabase Auth leaked-password protection is disabled. This is a dashboard Auth setting to review; no setting was changed during this inspection.

Performance advisor reported 37 currently unused indexes. Do not delete them just because they are unused now; several tables are empty or lightly used and the indexes may become useful as the store grows.

## 5. Database functions discovered

The schema exposes functions for:
- `create_store_order`
- `save_customer_address`
- `delete_customer_address`
- `admin_adjust_inventory`
- `admin_set_product_stock`
- `is_store_admin`

Some overloads are SECURITY DEFINER. Keep calls to privileged functions on the trusted server, verify authorization inside the function, and never expose admin inventory functions to a customer app.

No Supabase Edge Functions were listed at inspection time.

## 6. Recommended native app delivery sequence

1. Auth screens + secure token/session persistence.
2. Product details + category/search/sort filters using `/api/catalog`.
3. Persistent cart with quantity controls and stock refresh.
4. Account/profile + addresses using existing APIs.
5. Synced wishlist and notifications.
6. Order history and order detail using authenticated endpoints.
7. Checkout using `POST /api/orders`, with COD/payment options shown only when supported by the server's configured shipping/payment rules.
8. Add end-to-end tests for signed-out, signed-in, expired-session, empty-cart, out-of-stock and successful COD order flows.

## 7. Known gaps to resolve before calling the app production-ready

- No native login/session flow has been implemented yet.
- Current Android wishlist and profile screens are placeholders.
- Cart persistence currently stores product IDs only; quantity support and account merge are still needed.
- Native checkout, payment-provider integration and order tracking UI are not implemented yet.
- No variants currently exist in the database; UI should hide variant selection unless an API response includes variants.
- Brands, coupons, shipping zones and reviews tables are currently empty; avoid presenting these as populated features.
- API route contract tests and a full native Android build must pass before release.

## 8. Safety of this inspection

This review used schema metadata, advisor output, and read-only aggregate queries. No production rows were changed, no migrations were applied, and no secrets or customer PII were exported into this document.
