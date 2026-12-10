-- AURIX Commerce Admin modules: additive, re-runnable foundation.
-- Apply in Supabase SQL Editor after the existing profiles repair migration.
begin;

-- Ensure core dependencies exist before adding admin module extensions.
-- Existing store data is preserved; every object is created only when missing.
create table if not exists public.categories (
 id uuid primary key default gen_random_uuid(),
 name text not null, slug text not null unique,
 description text, image_url text, is_active boolean not null default true,
 sort_order integer not null default 0,
 created_at timestamptz not null default now()
);
create table if not exists public.brands (
 id uuid primary key default gen_random_uuid(),
 name text not null, slug text not null unique,
 logo_url text, description text,
 is_active boolean not null default true,
 created_at timestamptz not null default now()
);
create table if not exists public.products (
 id uuid primary key default gen_random_uuid(),
 category_id uuid references public.categories(id) on delete set null,
 brand_id uuid references public.brands(id) on delete set null,
 name text not null, slug text not null unique, sku text unique,
 short_description text, description text,
 price numeric(12,2) not null default 0 check(price>=0),
 compare_at_price numeric(12,2),
 currency text not null default 'INR',
 stock_quantity integer not null default 0,
 status text not null default 'draft',
 is_featured boolean not null default false,
 is_new boolean not null default false,
 images jsonb not null default '[]'::jsonb,
 attributes jsonb not null default '{}'::jsonb,
 seo_title text, seo_description text,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create table if not exists public.orders (
 id uuid primary key default gen_random_uuid(),
 order_number text not null unique default ('AX-'||upper(substr(replace(gen_random_uuid()::text,'-',''),1,10))),
 user_id uuid references auth.users(id) on delete set null,
 email text not null, phone text,
 status text not null default 'pending',
 payment_status text not null default 'pending',
 subtotal numeric(12,2) not null default 0,
 discount_total numeric(12,2) not null default 0,
 shipping_total numeric(12,2) not null default 0,
 grand_total numeric(12,2) not null default 0,
 currency text not null default 'INR',
 coupon_code text,
 shipping_address jsonb not null default '{}'::jsonb,
 notes text, created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create table if not exists public.order_items (
 id uuid primary key default gen_random_uuid(),
 order_id uuid not null references public.orders(id) on delete cascade,
 product_id uuid references public.products(id) on delete set null,
 product_name text not null, sku text,
 quantity integer not null check(quantity>0),
 unit_price numeric(12,2) not null default 0,
 line_total numeric(12,2) not null default 0,
 product_snapshot jsonb not null default '{}'::jsonb
);
create table if not exists public.coupons (
 id uuid primary key default gen_random_uuid(),
 code text not null unique, description text,
 discount_type text not null default 'percentage',
 discount_value numeric(12,2) not null default 0,
 min_order_value numeric(12,2) not null default 0,
 max_uses integer, used_count integer not null default 0,
 max_discount numeric(12,2),
 first_order_only boolean not null default false,
 customer_id uuid references auth.users(id) on delete set null,
 applies_to text not null default 'all',
 product_ids uuid[] not null default '{}',
 category_ids uuid[] not null default '{}',
 starts_at timestamptz, expires_at timestamptz,
 is_active boolean not null default false,
 created_at timestamptz not null default now()
);
create table if not exists public.payments (
 id uuid primary key default gen_random_uuid(),
 order_id uuid not null references public.orders(id) on delete cascade,
 provider text, provider_reference text,
 amount numeric(12,2) not null default 0,
 currency text not null default 'INR',
 status text not null default 'pending',
 metadata jsonb not null default '{}'::jsonb,
 created_at timestamptz not null default now()
);
create table if not exists public.inventory_movements (
 id uuid primary key default gen_random_uuid(),
 product_id uuid not null references public.products(id) on delete cascade,
 quantity_delta integer not null, reason text not null,
 reference_id uuid,
 created_by uuid references auth.users(id) on delete set null,
 created_at timestamptz not null default now()
);
create table if not exists public.admin_activity_log (
 id uuid primary key default gen_random_uuid(),
 admin_user_id uuid references auth.users(id) on delete set null,
 action text not null, entity_type text not null, entity_id uuid,
 details jsonb not null default '{}'::jsonb,
 created_at timestamptz not null default now()
);

alter table public.products enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.coupons enable row level security;
alter table public.payments enable row level security;
alter table public.inventory_movements enable row level security;
alter table public.admin_activity_log enable row level security;

-- Product catalogue, merchandising and stock controls.
alter table public.products
  add column if not exists barcode text,
  add column if not exists cost_price numeric(12,2),
  add column if not exists video_urls jsonb not null default '[]'::jsonb,
  add column if not exists tags text[] not null default '{}',
  add column if not exists is_best_seller boolean not null default false,
  add column if not exists is_trending boolean not null default false,
  add column if not exists is_visible boolean not null default true,
  add column if not exists published_at timestamptz,
  add column if not exists scheduled_publish_at timestamptz,
  add column if not exists low_stock_threshold integer not null default 5,
  add column if not exists reserved_stock integer not null default 0;

create table if not exists public.product_variants (
 id uuid primary key default gen_random_uuid(),
 product_id uuid not null references public.products(id) on delete cascade,
 sku text unique, barcode text, title text not null,
 attributes jsonb not null default '{}'::jsonb,
 price numeric(12,2), compare_at_price numeric(12,2),
 stock_quantity integer not null default 0,
 reserved_stock integer not null default 0,
 is_active boolean not null default true,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create table if not exists public.product_media (
 id uuid primary key default gen_random_uuid(),
 product_id uuid not null references public.products(id) on delete cascade,
 media_type text not null check(media_type in ('image','video')),
 media_url text not null, alt_text text, sort_order integer not null default 0,
 created_at timestamptz not null default now()
);
create table if not exists public.warehouses (
 id uuid primary key default gen_random_uuid(),
 name text not null, code text unique, address jsonb not null default '{}'::jsonb,
 is_active boolean not null default true, created_at timestamptz not null default now()
);
create table if not exists public.warehouse_stock (
 id uuid primary key default gen_random_uuid(),
 warehouse_id uuid not null references public.warehouses(id) on delete cascade,
 product_id uuid references public.products(id) on delete cascade,
 variant_id uuid references public.product_variants(id) on delete cascade,
 quantity integer not null default 0, reserved_quantity integer not null default 0,
 updated_at timestamptz not null default now(),
 check ((product_id is not null)::int + (variant_id is not null)::int = 1),
 unique(warehouse_id,product_id), unique(warehouse_id,variant_id)
);

-- Order lifecycle, notes, shipments and returns.
alter table public.orders
 add column if not exists packed_at timestamptz,
 add column if not exists shipped_at timestamptz,
 add column if not exists delivered_at timestamptz,
 add column if not exists tracking_number text,
 add column if not exists courier_name text,
 add column if not exists payment_method text,
 add column if not exists internal_notes text;

do $$ declare c record; begin
 for c in select conname from pg_constraint where conrelid='public.orders'::regclass and contype='c' and pg_get_constraintdef(oid) ilike '%status = any%' and pg_get_constraintdef(oid) not ilike '%payment_status%' loop
  execute format('alter table public.orders drop constraint %I',c.conname);
 end loop;
end $$;
alter table public.orders add constraint orders_status_admin_check
 check(status in ('pending','confirmed','processing','packed','shipped','out_for_delivery','delivered','cancelled','refunded','returned'));

create table if not exists public.order_events (
 id uuid primary key default gen_random_uuid(),
 order_id uuid not null references public.orders(id) on delete cascade,
 event_type text not null, note text, metadata jsonb not null default '{}'::jsonb,
 created_by uuid references auth.users(id) on delete set null,
 created_at timestamptz not null default now()
);
create table if not exists public.order_notes (
 id uuid primary key default gen_random_uuid(),
 order_id uuid not null references public.orders(id) on delete cascade,
 note text not null, is_customer_visible boolean not null default false,
 created_by uuid references auth.users(id) on delete set null,
 created_at timestamptz not null default now()
);
create table if not exists public.shipments (
 id uuid primary key default gen_random_uuid(),
 order_id uuid not null references public.orders(id) on delete cascade,
 courier text, tracking_number text, tracking_url text,
 status text not null default 'pending',
 shipping_label_url text, shipped_at timestamptz, delivered_at timestamptz,
 metadata jsonb not null default '{}'::jsonb, created_at timestamptz not null default now()
);
create table if not exists public.return_requests (
 id uuid primary key default gen_random_uuid(),
 order_id uuid not null references public.orders(id) on delete cascade,
 user_id uuid references auth.users(id) on delete set null,
 request_type text not null default 'return' check(request_type in ('return','exchange','refund')),
 reason text not null, details text,
 status text not null default 'requested' check(status in ('requested','approved','rejected','pickup_scheduled','received','refunded','exchanged','closed')),
 resolution_note text, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);

-- Customer relationship management.
create table if not exists public.customer_notes (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 note text not null, created_by uuid references auth.users(id) on delete set null,
 created_at timestamptz not null default now()
);
create table if not exists public.customer_groups (
 id uuid primary key default gen_random_uuid(),
 name text not null unique, description text,
 created_at timestamptz not null default now()
);
create table if not exists public.customer_group_members (
 group_id uuid not null references public.customer_groups(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 created_at timestamptz not null default now(),
 primary key(group_id,user_id)
);

-- Coupon rules, shipping configuration and tax setup.
-- Coupon extensions are included in CREATE TABLE above for clean installs.

create table if not exists public.shipping_zones (
 id uuid primary key default gen_random_uuid(),
 name text not null, pincodes text[] not null default '{}',
 states text[] not null default '{}',
 shipping_charge numeric(12,2) not null default 0,
 free_shipping_minimum numeric(12,2),
 cod_available boolean not null default true,
 estimated_min_days integer, estimated_max_days integer,
 is_active boolean not null default true, created_at timestamptz not null default now()
);
create table if not exists public.tax_rules (
 id uuid primary key default gen_random_uuid(),
 name text not null, tax_rate numeric(7,3) not null default 0,
 applies_to text not null default 'all', is_active boolean not null default true,
 created_at timestamptz not null default now()
);

-- CMS, SEO, redirects and tracking configuration (secrets must be stored server-side).
create table if not exists public.custom_pages (
 id uuid primary key default gen_random_uuid(),
 title text not null, slug text not null unique,
 content jsonb not null default '{}'::jsonb,
 status text not null default 'draft' check(status in ('draft','published','archived')),
 seo_title text, seo_description text, canonical_url text,
 published_at timestamptz, updated_at timestamptz not null default now()
);
create table if not exists public.seo_redirects (
 id uuid primary key default gen_random_uuid(),
 source_path text not null unique, destination_url text not null,
 status_code integer not null default 301 check(status_code in (301,302)),
 is_active boolean not null default true, created_at timestamptz not null default now()
);
create table if not exists public.marketing_integrations (
 id uuid primary key default gen_random_uuid(),
 provider text not null unique, public_config jsonb not null default '{}'::jsonb,
 is_enabled boolean not null default false,
 secret_reference text, updated_at timestamptz not null default now()
);
create table if not exists public.marketing_campaigns (
 id uuid primary key default gen_random_uuid(),
 name text not null, channel text not null,
 utm_source text, utm_medium text, utm_campaign text,
 starts_at timestamptz, ends_at timestamptz,
 status text not null default 'draft', metadata jsonb not null default '{}'::jsonb,
 created_at timestamptz not null default now()
);

-- Notifications, integrations and security audit.
create table if not exists public.notification_templates (
 id uuid primary key default gen_random_uuid(),
 channel text not null check(channel in ('email','sms','whatsapp','in_app')),
 event_key text not null, subject text, body text not null,
 is_active boolean not null default true, updated_at timestamptz not null default now(),
 unique(channel,event_key)
);
create table if not exists public.admin_notification_preferences (
 id uuid primary key default gen_random_uuid(),
 admin_user_id uuid not null references auth.users(id) on delete cascade,
 event_key text not null, channel text not null,
 is_enabled boolean not null default true,
 unique(admin_user_id,event_key,channel)
);
create table if not exists public.webhook_endpoints (
 id uuid primary key default gen_random_uuid(),
 name text not null, endpoint_url text not null,
 event_types text[] not null default '{}',
 secret_reference text, is_active boolean not null default false,
 created_at timestamptz not null default now()
);
create table if not exists public.admin_login_events (
 id uuid primary key default gen_random_uuid(),
 user_id uuid references auth.users(id) on delete set null,
 event_type text not null, ip_hash text, user_agent text,
 created_at timestamptz not null default now()
);
create table if not exists public.admin_backups (
 id uuid primary key default gen_random_uuid(),
 backup_type text not null, storage_reference text,
 status text not null default 'requested',
 created_at timestamptz not null default now()
);

-- Lock all newly exposed tables to server/admin access.
do $$ declare t text; begin
 foreach t in array array[
 'product_variants','product_media','warehouses','warehouse_stock',
 'order_events','order_notes','shipments','return_requests',
 'customer_notes','customer_groups','customer_group_members',
 'shipping_zones','tax_rules','custom_pages','seo_redirects',
 'marketing_integrations','marketing_campaigns','notification_templates',
 'admin_notification_preferences','webhook_endpoints','admin_login_events','admin_backups'
 ] loop
  execute format('alter table public.%I enable row level security',t);
  execute format('drop policy if exists %I on public.%I',t||'_admin_all',t);
  execute format('create policy %I on public.%I for all to authenticated using (public.is_store_admin()) with check (public.is_store_admin())',t||'_admin_all',t);
 end loop;
end $$;

create index if not exists order_events_order_created_idx on public.order_events(order_id,created_at desc);
create index if not exists shipments_order_created_idx on public.shipments(order_id,created_at desc);
create index if not exists return_requests_status_created_idx on public.return_requests(status,created_at desc);
create index if not exists customer_notes_user_created_idx on public.customer_notes(user_id,created_at desc);
create index if not exists products_low_stock_idx on public.products(stock_quantity) where status='active';
create index if not exists custom_pages_status_idx on public.custom_pages(status);
commit;
notify pgrst,'reload schema';
