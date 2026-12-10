-- AURIX content, support and marketing tables (review before applying).
create table if not exists public.user_roles (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
 role text not null check(role in ('admin','staff','customer')), created_at timestamptz not null default now(),
 unique(user_id,role)
);
create table if not exists public.product_images (
 id uuid primary key default gen_random_uuid(), product_id uuid not null references public.products(id) on delete cascade,
 image_url text not null, alt_text text, sort_order int not null default 0, created_at timestamptz not null default now()
);
create table if not exists public.coupons (
 id uuid primary key default gen_random_uuid(), code text not null unique, description text,
 discount_type text not null check(discount_type in ('percentage','fixed')), discount_value numeric(12,2) not null check(discount_value>0),
 minimum_order numeric(12,2) not null default 0, starts_at timestamptz, ends_at timestamptz,
 usage_limit int, usage_count int not null default 0, is_active boolean not null default false,
 created_at timestamptz not null default now()
);
create table if not exists public.coupon_redemptions (
 id uuid primary key default gen_random_uuid(), coupon_id uuid not null references public.coupons(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade, order_id uuid references public.orders(id) on delete set null,
 redeemed_at timestamptz not null default now(), unique(coupon_id,user_id,order_id)
);
create table if not exists public.newsletter_subscribers (
 id uuid primary key default gen_random_uuid(), email text not null unique, consent_at timestamptz,
 status text not null default 'pending' check(status in ('pending','active','unsubscribed')),
 created_at timestamptz not null default now()
);
create table if not exists public.banners (
 id uuid primary key default gen_random_uuid(), title text not null, subtitle text, image_url text,
 target_url text, placement text not null default 'home', is_active boolean not null default false,
 starts_at timestamptz, ends_at timestamptz, sort_order int not null default 0, created_at timestamptz not null default now()
);
create table if not exists public.homepage_sections (
 id uuid primary key default gen_random_uuid(), section_key text not null unique, title text, content jsonb not null default '{}'::jsonb,
 is_active boolean not null default false, sort_order int not null default 0, updated_at timestamptz not null default now()
);
create table if not exists public.blog_categories (
 id uuid primary key default gen_random_uuid(), name text not null, slug text not null unique, description text
);
create table if not exists public.blog_posts (
 id uuid primary key default gen_random_uuid(), category_id uuid references public.blog_categories(id) on delete set null,
 title text not null, slug text not null unique, excerpt text, body text not null default '', cover_image text,
 status text not null default 'draft' check(status in ('draft','published','archived')),
 published_at timestamptz, seo_title text, seo_description text, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.product_questions (
 id uuid primary key default gen_random_uuid(), product_id uuid not null references public.products(id) on delete cascade,
 user_id uuid references auth.users(id) on delete set null, question text not null, answer text,
 status text not null default 'pending' check(status in ('pending','answered','hidden')), created_at timestamptz not null default now()
);
create table if not exists public.support_tickets (
 id uuid primary key default gen_random_uuid(), user_id uuid references auth.users(id) on delete set null,
 email text not null, subject text not null, message text not null,
 status text not null default 'open' check(status in ('open','in_progress','resolved','closed')),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.site_settings (
 key text primary key, value jsonb not null default '{}'::jsonb, updated_at timestamptz not null default now()
);
alter table public.user_roles enable row level security;
alter table public.product_images enable row level security;
alter table public.coupons enable row level security;
alter table public.coupon_redemptions enable row level security;
alter table public.newsletter_subscribers enable row level security;
alter table public.banners enable row level security;
alter table public.homepage_sections enable row level security;
alter table public.blog_categories enable row level security;
alter table public.blog_posts enable row level security;
alter table public.product_questions enable row level security;
alter table public.support_tickets enable row level security;
alter table public.site_settings enable row level security;
create policy "users read own roles" on public.user_roles for select to authenticated using(user_id=auth.uid() or public.is_store_admin());
create policy "admins manage roles" on public.user_roles for all to authenticated using(public.is_store_admin()) with check(public.is_store_admin());
create policy "public reads product images" on public.product_images for select to anon,authenticated using(exists(select 1 from public.products p where p.id=product_id and p.status='active') or public.is_store_admin());
create policy "admins manage product images" on public.product_images for all to authenticated using(public.is_store_admin()) with check(public.is_store_admin());
create policy "public reads active coupons" on public.coupons for select to anon,authenticated using(is_active or public.is_store_admin());
create policy "admins manage coupons" on public.coupons for all to authenticated using(public.is_store_admin()) with check(public.is_store_admin());
create policy "users read own coupon redemptions" on public.coupon_redemptions for select to authenticated using(user_id=auth.uid() or public.is_store_admin());
create policy "admins manage redemptions" on public.coupon_redemptions for all to authenticated using(public.is_store_admin()) with check(public.is_store_admin());
create policy "admins manage newsletter" on public.newsletter_subscribers for all to authenticated using(public.is_store_admin()) with check(public.is_store_admin());
create policy "public reads active banners" on public.banners for select to anon,authenticated using(is_active or public.is_store_admin());
create policy "admins manage banners" on public.banners for all to authenticated using(public.is_store_admin()) with check(public.is_store_admin());
create policy "public reads active homepage sections" on public.homepage_sections for select to anon,authenticated using(is_active or public.is_store_admin());
create policy "admins manage homepage sections" on public.homepage_sections for all to authenticated using(public.is_store_admin()) with check(public.is_store_admin());
create policy "public reads published blog" on public.blog_posts for select to anon,authenticated using(status='published' or public.is_store_admin());
create policy "admins manage blog" on public.blog_posts for all to authenticated using(public.is_store_admin()) with check(public.is_store_admin());
create policy "public reads blog categories" on public.blog_categories for select to anon,authenticated using(true);
create policy "admins manage blog categories" on public.blog_categories for all to authenticated using(public.is_store_admin()) with check(public.is_store_admin());
create policy "public reads answered questions" on public.product_questions for select to anon,authenticated using(status='answered' or user_id=auth.uid() or public.is_store_admin());
create policy "signed-in users ask product questions" on public.product_questions for insert to authenticated with check(user_id=auth.uid());
create policy "admins manage questions" on public.product_questions for all to authenticated using(public.is_store_admin()) with check(public.is_store_admin());
create policy "users create support tickets" on public.support_tickets for insert to authenticated with check(user_id=auth.uid());
create policy "users read own support tickets" on public.support_tickets for select to authenticated using(user_id=auth.uid() or public.is_store_admin());
create policy "admins manage support tickets" on public.support_tickets for all to authenticated using(public.is_store_admin()) with check(public.is_store_admin());
create policy "public reads public site settings" on public.site_settings for select to anon,authenticated using(key in ('store_name','support_email','social_links'));
create policy "admins manage site settings" on public.site_settings for all to authenticated using(public.is_store_admin()) with check(public.is_store_admin());
create index if not exists products_active_slug_idx on public.products(status,slug);
create index if not exists product_images_product_sort_idx on public.product_images(product_id,sort_order);
create index if not exists blog_posts_status_published_idx on public.blog_posts(status,published_at desc);
