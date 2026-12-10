-- AURIX commerce schema. Review before applying to a production database.
create extension if not exists pgcrypto;
create or replace function public.is_store_admin() returns boolean
language sql stable security invoker set search_path = '' as $$
  select coalesce((auth.jwt()->'app_metadata'->>'role') = 'admin', false)
$$;

create table if not exists public.profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 full_name text, phone text, avatar_url text, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.categories (
 id uuid primary key default gen_random_uuid(), parent_id uuid references public.categories(id) on delete set null,
 name text not null, slug text not null unique, description text, image_url text, is_active boolean not null default true,
 sort_order int not null default 0, created_at timestamptz not null default now()
);
create table if not exists public.brands (
 id uuid primary key default gen_random_uuid(), name text not null, slug text not null unique, logo_url text, description text,
 is_active boolean not null default true, created_at timestamptz not null default now()
);
create table if not exists public.products (
 id uuid primary key default gen_random_uuid(), category_id uuid references public.categories(id) on delete set null,
 brand_id uuid references public.brands(id) on delete set null, name text not null, slug text not null unique,
 sku text unique, short_description text, description text, price numeric(12,2) not null check(price>=0),
 compare_at_price numeric(12,2) check(compare_at_price is null or compare_at_price>=0), currency text not null default 'INR',
 stock_quantity int not null default 0 check(stock_quantity>=0), status text not null default 'draft' check(status in ('draft','active','archived')),
 is_featured boolean not null default false, is_new boolean not null default false, images jsonb not null default '[]'::jsonb,
 attributes jsonb not null default '{}'::jsonb, seo_title text, seo_description text, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.addresses (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
 recipient_name text not null, phone text not null, line1 text not null, line2 text, city text not null, state text not null,
 postal_code text not null, country text not null default 'India', is_default boolean not null default false, created_at timestamptz not null default now()
);
create table if not exists public.coupons (
 id uuid primary key default gen_random_uuid(), code text not null unique, description text,
 discount_type text not null check(discount_type in ('percentage','fixed')), discount_value numeric(12,2) not null check(discount_value>0),
 min_order_value numeric(12,2) not null default 0, max_uses int, used_count int not null default 0,
 starts_at timestamptz, expires_at timestamptz, is_active boolean not null default true, created_at timestamptz not null default now()
);
create table if not exists public.orders (
 id uuid primary key default gen_random_uuid(), order_number text not null unique default ('AX-'||upper(substr(replace(gen_random_uuid()::text,'-',''),1,10))),
 user_id uuid references auth.users(id) on delete set null, email text not null, phone text,
 status text not null default 'pending' check(status in ('pending','confirmed','processing','shipped','delivered','cancelled','refunded')),
 payment_status text not null default 'pending' check(payment_status in ('pending','paid','failed','refunded')),
 subtotal numeric(12,2) not null default 0, discount_total numeric(12,2) not null default 0, shipping_total numeric(12,2) not null default 0,
 grand_total numeric(12,2) not null default 0, currency text not null default 'INR', coupon_code text,
 shipping_address jsonb not null default '{}'::jsonb, notes text, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.order_items (
 id uuid primary key default gen_random_uuid(), order_id uuid not null references public.orders(id) on delete cascade,
 product_id uuid references public.products(id) on delete set null, product_name text not null, sku text,
 quantity int not null check(quantity>0), unit_price numeric(12,2) not null check(unit_price>=0), line_total numeric(12,2) not null check(line_total>=0), product_snapshot jsonb not null default '{}'::jsonb
);
create table if not exists public.payments (
 id uuid primary key default gen_random_uuid(), order_id uuid not null references public.orders(id) on delete cascade,
 provider text, provider_reference text, amount numeric(12,2) not null, currency text not null default 'INR',
 status text not null default 'pending', metadata jsonb not null default '{}'::jsonb, created_at timestamptz not null default now()
);
create table if not exists public.wishlists (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
 product_id uuid not null references public.products(id) on delete cascade, created_at timestamptz not null default now(), unique(user_id,product_id)
);
create table if not exists public.reviews (
 id uuid primary key default gen_random_uuid(), product_id uuid not null references public.products(id) on delete cascade,
 user_id uuid references auth.users(id) on delete set null, rating int not null check(rating between 1 and 5), title text, body text,
 status text not null default 'pending' check(status in ('pending','published','rejected')), created_at timestamptz not null default now()
);
create table if not exists public.blog_posts (
 id uuid primary key default gen_random_uuid(), author_id uuid references auth.users(id) on delete set null,
 title text not null, slug text not null unique, excerpt text, content text not null default '', cover_image text,
 status text not null default 'draft' check(status in ('draft','pending','published','rejected')),
 published_at timestamptz, seo_title text, seo_description text, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.banners (
 id uuid primary key default gen_random_uuid(), title text not null, image_url text, target_url text,
 placement text not null default 'homepage', is_active boolean not null default true, sort_order int not null default 0, created_at timestamptz not null default now()
);
create table if not exists public.newsletter_subscribers (
 id uuid primary key default gen_random_uuid(), email text not null unique, is_active boolean not null default true, created_at timestamptz not null default now()
);
create table if not exists public.support_tickets (
 id uuid primary key default gen_random_uuid(), user_id uuid references auth.users(id) on delete set null,
 email text not null, subject text not null, message text not null, status text not null default 'open' check(status in ('open','in_progress','resolved','closed')),
 created_at timestamptz not null default now()
);
create table if not exists public.store_settings (
 key text primary key, value jsonb not null default '{}'::jsonb, updated_at timestamptz not null default now()
);
create table if not exists public.inventory_movements (
 id uuid primary key default gen_random_uuid(), product_id uuid not null references public.products(id) on delete cascade,
 quantity_delta int not null, reason text not null, reference_id uuid, created_by uuid references auth.users(id) on delete set null, created_at timestamptz not null default now()
);

-- RLS enabled on every exposed table.
do $$ declare t text; begin
 foreach t in array array['profiles','categories','brands','products','addresses','coupons','orders','order_items','payments','wishlists','reviews','blog_posts','banners','newsletter_subscribers','support_tickets','store_settings','inventory_movements'] loop
  execute format('alter table public.%I enable row level security',t);
 end loop;
end $$;

-- Public catalogue reads; admin writes require app_metadata.role = admin.
create policy "active categories are public" on public.categories for select to anon, authenticated using (is_active or public.is_store_admin());
create policy "admin manages categories" on public.categories for all to authenticated using (public.is_store_admin()) with check (public.is_store_admin());
create policy "active brands are public" on public.brands for select to anon, authenticated using (is_active or public.is_store_admin());
create policy "admin manages brands" on public.brands for all to authenticated using (public.is_store_admin()) with check (public.is_store_admin());
create policy "active products are public" on public.products for select to anon, authenticated using (status='active' or public.is_store_admin());
create policy "admin manages products" on public.products for all to authenticated using (public.is_store_admin()) with check (public.is_store_admin());
create policy "published blog public" on public.blog_posts for select to anon, authenticated using (status='published' or author_id=auth.uid() or public.is_store_admin());
create policy "authors submit blog drafts" on public.blog_posts for insert to authenticated with check (author_id=auth.uid() and status in ('draft','pending'));
create policy "admin manages blog" on public.blog_posts for all to authenticated using (public.is_store_admin()) with check (public.is_store_admin());
create policy "active banners public" on public.banners for select to anon, authenticated using (is_active or public.is_store_admin());
create policy "admin manages banners" on public.banners for all to authenticated using (public.is_store_admin()) with check (public.is_store_admin());
create policy "own profile read" on public.profiles for select to authenticated using (id=auth.uid() or public.is_store_admin());
create policy "own profile insert" on public.profiles for insert to authenticated with check (id=auth.uid());
create policy "own profile update" on public.profiles for update to authenticated using (id=auth.uid() or public.is_store_admin()) with check (id=auth.uid() or public.is_store_admin());
create policy "own addresses all" on public.addresses for all to authenticated using (user_id=auth.uid() or public.is_store_admin()) with check (user_id=auth.uid() or public.is_store_admin());
create policy "own wishlist all" on public.wishlists for all to authenticated using (user_id=auth.uid() or public.is_store_admin()) with check (user_id=auth.uid() or public.is_store_admin());
create policy "own orders read" on public.orders for select to authenticated using (user_id=auth.uid() or public.is_store_admin());
create policy "own order items read" on public.order_items for select to authenticated using (exists(select 1 from public.orders o where o.id=order_id and (o.user_id=auth.uid() or public.is_store_admin())));
create policy "admin manages orders" on public.orders for all to authenticated using (public.is_store_admin()) with check (public.is_store_admin());
create policy "admin manages order items" on public.order_items for all to authenticated using (public.is_store_admin()) with check (public.is_store_admin());
create policy "own payments read" on public.payments for select to authenticated using (exists(select 1 from public.orders o where o.id=order_id and (o.user_id=auth.uid() or public.is_store_admin())));
create policy "admin manages payments" on public.payments for all to authenticated using (public.is_store_admin()) with check (public.is_store_admin());
create policy "published reviews public" on public.reviews for select to anon, authenticated using (status='published' or user_id=auth.uid() or public.is_store_admin());
create policy "signed in customer submits review" on public.reviews for insert to authenticated with check (user_id=auth.uid() and status='pending');
create policy "admin manages reviews" on public.reviews for all to authenticated using (public.is_store_admin()) with check (public.is_store_admin());
create policy "public can subscribe" on public.newsletter_subscribers for insert to anon, authenticated with check (true);
create policy "admin manages subscribers" on public.newsletter_subscribers for all to authenticated using (public.is_store_admin()) with check (public.is_store_admin());
create policy "customer creates support ticket" on public.support_tickets for insert to anon, authenticated with check (user_id is null or user_id=auth.uid());
create policy "customer reads own tickets" on public.support_tickets for select to authenticated using (user_id=auth.uid() or public.is_store_admin());
create policy "admin manages tickets" on public.support_tickets for all to authenticated using (public.is_store_admin()) with check (public.is_store_admin());
create policy "admin reads coupons" on public.coupons for select to authenticated using (public.is_store_admin());
create policy "admin manages coupons" on public.coupons for all to authenticated using (public.is_store_admin()) with check (public.is_store_admin());
create policy "public reads safe store settings" on public.store_settings for select to anon, authenticated using (key in ('store_name','currency','support_email','shipping_threshold'));
create policy "admin manages settings" on public.store_settings for all to authenticated using (public.is_store_admin()) with check (public.is_store_admin());
create policy "admin manages inventory movements" on public.inventory_movements for all to authenticated using (public.is_store_admin()) with check (public.is_store_admin());

create index if not exists products_category_idx on public.products(category_id);
create index if not exists products_status_idx on public.products(status);
create index if not exists orders_user_created_idx on public.orders(user_id,created_at desc);
create index if not exists blog_posts_status_published_idx on public.blog_posts(status,published_at desc);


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


-- AURIX non-GST receipt numbering. Review with a qualified Indian tax professional before production.
alter table public.orders add column if not exists invoice_number text unique;
create table if not exists public.invoice_counters (
 invoice_year integer primary key,
 last_number bigint not null default 0
);
alter table public.invoice_counters enable row level security;
create or replace function public.next_invoice_number() returns text
language plpgsql security definer set search_path=public as $$
declare y integer; n bigint;
begin
 y:=extract(year from current_date)::integer;
 insert into public.invoice_counters(invoice_year,last_number) values(y,1)
 on conflict(invoice_year) do update set last_number=public.invoice_counters.last_number+1
 returning last_number into n;
 return 'INV-'||y::text||'-'||lpad(n::text,6,'0');
end;
$$;
revoke all on function public.next_invoice_number() from public,anon,authenticated;
grant execute on function public.next_invoice_number() to service_role;


-- Atomic order creation: locks inventory, validates server-side prices and creates order + items together.
create or replace function public.create_store_order(
 p_customer jsonb,
 p_address jsonb,
 p_notes text,
 p_items jsonb
) returns jsonb
language plpgsql
security definer
set search_path=''
as $$
declare
 item jsonb;
 product_row record;
 qty integer;
 subtotal_value numeric(12,2):=0;
 invoice_value text;
 order_row public.orders%rowtype;
 line_value numeric(12,2);
 result_items jsonb:='[]'::jsonb;
 item_count integer;
begin
 if jsonb_typeof(p_items)<>'array' then raise exception 'Cart items are invalid'; end if;
 item_count:=jsonb_array_length(p_items);
 if item_count<1 or item_count>30 then raise exception 'Cart must contain between 1 and 30 products'; end if;
 if coalesce(p_customer->>'name','')='' or coalesce(p_customer->>'email','')='' or coalesce(p_customer->>'phone','')='' then raise exception 'Customer details are incomplete'; end if;
 if coalesce(p_address->>'line1','')='' or coalesce(p_address->>'city','')='' or coalesce(p_address->>'state','')='' or coalesce(p_address->>'postal_code','') !~ '^\d{6}$' then raise exception 'Delivery address is incomplete'; end if;
 for item in select value from jsonb_array_elements(p_items) loop
  qty:=coalesce((item->>'quantity')::integer,0);
  if qty<1 or qty>20 then raise exception 'Invalid product quantity'; end if;
  select id,name,slug,sku,price,stock_quantity,status into product_row
   from public.products where slug=item->>'slug' for update;
  if not found or product_row.status<>'active' then raise exception 'Product % is unavailable',item->>'slug'; end if;
  if product_row.stock_quantity<qty then raise exception 'Insufficient stock for %',product_row.name; end if;
  line_value:=product_row.price*qty;
  subtotal_value:=subtotal_value+line_value;
  result_items:=result_items||jsonb_build_array(jsonb_build_object('product_id',product_row.id,'product_name',product_row.name,'sku',product_row.sku,'quantity',qty,'unit_price',product_row.price,'line_total',line_value));
 end loop;
 invoice_value:=public.next_invoice_number();
 insert into public.orders(invoice_number,email,phone,status,payment_status,subtotal,discount_total,shipping_total,grand_total,currency,shipping_address,notes)
 values(invoice_value,lower(trim(p_customer->>'email')),trim(p_customer->>'phone'),'pending','pending',subtotal_value,0,0,subtotal_value,'INR',p_address||jsonb_build_object('recipient_name',trim(p_customer->>'name')),left(coalesce(p_notes,''),1000))
 returning * into order_row;
 for item in select value from jsonb_array_elements(result_items) loop
  insert into public.order_items(order_id,product_id,product_name,sku,quantity,unit_price,line_total)
  values(order_row.id,(item->>'product_id')::uuid,item->>'product_name',item->>'sku',(item->>'quantity')::integer,(item->>'unit_price')::numeric,(item->>'line_total')::numeric);
  update public.products set stock_quantity=stock_quantity-(item->>'quantity')::integer,updated_at=now()
   where id=(item->>'product_id')::uuid;
 end loop;
 return jsonb_build_object(
  'order_id',order_row.id,'order_number',order_row.order_number,'invoice_number',order_row.invoice_number,
  'created_at',order_row.created_at,'subtotal',order_row.subtotal,'grand_total',order_row.grand_total,
  'payment_status',order_row.payment_status,'status',order_row.status,'shipping_address',order_row.shipping_address,
  'email',order_row.email,'phone',order_row.phone,'customer_name',trim(p_customer->>'name'),
  'items',result_items,'payment_method','Cash on Delivery request'
 );
end;
$$;
revoke all on function public.create_store_order(jsonb,jsonb,text,jsonb) from public,anon,authenticated;
grant execute on function public.create_store_order(jsonb,jsonb,text,jsonb) to service_role;


-- Order payment preference field.
alter table public.orders add column if not exists payment_method text not null default 'cod';


-- Atomic order creation: locks inventory, validates server-side prices and creates order + items together.
create or replace function public.create_store_order(
 p_customer jsonb,
 p_address jsonb,
 p_notes text,
 p_items jsonb
) returns jsonb
language plpgsql
security definer
set search_path=''
as $$
declare
 item jsonb;
 product_row record;
 qty integer;
 subtotal_value numeric(12,2):=0;
 invoice_value text;
 order_row public.orders%rowtype;
 line_value numeric(12,2);
 result_items jsonb:='[]'::jsonb;
 item_count integer;
begin
 if jsonb_typeof(p_items)<>'array' then raise exception 'Cart items are invalid'; end if;
 item_count:=jsonb_array_length(p_items);
 if item_count<1 or item_count>30 then raise exception 'Cart must contain between 1 and 30 products'; end if;
 if coalesce(p_customer->>'name','')='' or coalesce(p_customer->>'email','')='' or coalesce(p_customer->>'phone','')='' then raise exception 'Customer details are incomplete'; end if;
 if coalesce(p_address->>'line1','')='' or coalesce(p_address->>'city','')='' or coalesce(p_address->>'state','')='' or coalesce(p_address->>'postal_code','') !~ '^\d{6}$' then raise exception 'Delivery address is incomplete'; end if;
 for item in select value from jsonb_array_elements(p_items) loop
  qty:=coalesce((item->>'quantity')::integer,0);
  if qty<1 or qty>20 then raise exception 'Invalid product quantity'; end if;
  select id,name,slug,sku,price,stock_quantity,status into product_row
   from public.products where slug=item->>'slug' for update;
  if not found or product_row.status<>'active' then raise exception 'Product % is unavailable',item->>'slug'; end if;
  if product_row.stock_quantity<qty then raise exception 'Insufficient stock for %',product_row.name; end if;
  line_value:=product_row.price*qty;
  subtotal_value:=subtotal_value+line_value;
  result_items:=result_items||jsonb_build_array(jsonb_build_object('product_id',product_row.id,'product_name',product_row.name,'sku',product_row.sku,'quantity',qty,'unit_price',product_row.price,'line_total',line_value));
 end loop;
 invoice_value:=public.next_invoice_number();
 insert into public.orders(invoice_number,payment_method,email,phone,status,payment_status,subtotal,discount_total,shipping_total,grand_total,currency,shipping_address,notes)
 values(invoice_value,'cod',lower(trim(p_customer->>'email')),trim(p_customer->>'phone'),'pending','pending',subtotal_value,0,0,subtotal_value,'INR',p_address||jsonb_build_object('recipient_name',trim(p_customer->>'name')),left(coalesce(p_notes,''),1000))
 returning * into order_row;
 for item in select value from jsonb_array_elements(result_items) loop
  insert into public.order_items(order_id,product_id,product_name,sku,quantity,unit_price,line_total)
  values(order_row.id,(item->>'product_id')::uuid,item->>'product_name',item->>'sku',(item->>'quantity')::integer,(item->>'unit_price')::numeric,(item->>'line_total')::numeric);
  update public.products set stock_quantity=stock_quantity-(item->>'quantity')::integer,updated_at=now()
   where id=(item->>'product_id')::uuid;
 end loop;
 return jsonb_build_object(
  'order_id',order_row.id,'order_number',order_row.order_number,'invoice_number',order_row.invoice_number,
  'created_at',order_row.created_at,'subtotal',order_row.subtotal,'grand_total',order_row.grand_total,
  'payment_status',order_row.payment_status,'status',order_row.status,'shipping_address',order_row.shipping_address,
  'email',order_row.email,'phone',order_row.phone,'customer_name',trim(p_customer->>'name'),
  'items',result_items,'payment_method','Cash on Delivery request'
 );
end;
$$;
revoke all on function public.create_store_order(jsonb,jsonb,text,jsonb) from public,anon,authenticated;
grant execute on function public.create_store_order(jsonb,jsonb,text,jsonb) to service_role;


-- Product variants and inventory support.
create table if not exists public.product_variants (
 id uuid primary key default gen_random_uuid(),
 product_id uuid not null references public.products(id) on delete cascade,
 name text not null,
 sku text unique,
 price numeric(12,2) not null check(price>=0),
 compare_at_price numeric(12,2) check(compare_at_price is null or compare_at_price>=0),
 stock_quantity integer not null default 0 check(stock_quantity>=0),
 is_active boolean not null default true,
 sort_order integer not null default 0,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
alter table public.order_items add column if not exists variant_id uuid references public.product_variants(id) on delete set null;
alter table public.product_variants enable row level security;
create policy "public reads active product variants" on public.product_variants for select to anon,authenticated using(is_active and exists(select 1 from public.products p where p.id=product_id and p.status='active') or public.is_store_admin());
create policy "admins manage product variants" on public.product_variants for all to authenticated using(public.is_store_admin()) with check(public.is_store_admin());
create index if not exists product_variants_product_sort_idx on public.product_variants(product_id,sort_order);

-- Replace order RPC to validate and reserve either simple product stock or variant stock.
create or replace function public.create_store_order(
 p_customer jsonb,p_address jsonb,p_notes text,p_items jsonb
) returns jsonb language plpgsql security definer set search_path='' as $$
declare
 item jsonb; product_row record; variant_row record; qty integer;
 subtotal_value numeric(12,2):=0; invoice_value text; order_row public.orders%rowtype;
 line_value numeric(12,2); result_items jsonb:='[]'::jsonb; item_count integer;
begin
 if jsonb_typeof(p_items)<>'array' then raise exception 'Cart items are invalid'; end if;
 item_count:=jsonb_array_length(p_items);
 if item_count<1 or item_count>30 then raise exception 'Cart must contain between 1 and 30 products'; end if;
 if coalesce(p_customer->>'name','')='' or coalesce(p_customer->>'email','')='' or coalesce(p_customer->>'phone','')='' then raise exception 'Customer details are incomplete'; end if;
 if coalesce(p_address->>'line1','')='' or coalesce(p_address->>'city','')='' or coalesce(p_address->>'state','')='' or coalesce(p_address->>'postal_code','') !~ '^\d{6}$' then raise exception 'Delivery address is incomplete'; end if;
 for item in select value from jsonb_array_elements(p_items) loop
  qty:=coalesce((item->>'quantity')::integer,0);
  if qty<1 or qty>20 then raise exception 'Invalid product quantity'; end if;
  select id,name,slug,sku,price,stock_quantity,status into product_row from public.products where slug=item->>'slug' for update;
  if not found or product_row.status<>'active' then raise exception 'Product % is unavailable',item->>'slug'; end if;
  if coalesce(item->>'variant_id','')<>'' then
   select id,name,sku,price,compare_at_price,stock_quantity,is_active into variant_row from public.product_variants where id=(item->>'variant_id')::uuid and product_id=product_row.id for update;
   if not found or not variant_row.is_active then raise exception 'Selected product option is unavailable'; end if;
   if variant_row.stock_quantity<qty then raise exception 'Insufficient stock for %',variant_row.name; end if;
   line_value:=variant_row.price*qty;
   result_items:=result_items||jsonb_build_array(jsonb_build_object('product_id',product_row.id,'variant_id',variant_row.id,'product_name',product_row.name||' — '||variant_row.name,'sku',coalesce(variant_row.sku,product_row.sku),'quantity',qty,'unit_price',variant_row.price,'line_total',line_value));
  else
   if product_row.stock_quantity<qty then raise exception 'Insufficient stock for %',product_row.name; end if;
   line_value:=product_row.price*qty;
   result_items:=result_items||jsonb_build_array(jsonb_build_object('product_id',product_row.id,'variant_id',null,'product_name',product_row.name,'sku',product_row.sku,'quantity',qty,'unit_price',product_row.price,'line_total',line_value));
  end if;
  subtotal_value:=subtotal_value+line_value;
 end loop;
 invoice_value:=public.next_invoice_number();
 insert into public.orders(invoice_number,payment_method,email,phone,status,payment_status,subtotal,discount_total,shipping_total,grand_total,currency,shipping_address,notes)
 values(invoice_value,'cod',lower(trim(p_customer->>'email')),trim(p_customer->>'phone'),'pending','pending',subtotal_value,0,0,subtotal_value,'INR',p_address||jsonb_build_object('recipient_name',trim(p_customer->>'name')),left(coalesce(p_notes,''),1000))
 returning * into order_row;
 for item in select value from jsonb_array_elements(result_items) loop
  insert into public.order_items(order_id,product_id,variant_id,product_name,sku,quantity,unit_price,line_total)
  values(order_row.id,(item->>'product_id')::uuid,nullif(item->>'variant_id','')::uuid,item->>'product_name',item->>'sku',(item->>'quantity')::integer,(item->>'unit_price')::numeric,(item->>'line_total')::numeric);
  if coalesce(item->>'variant_id','')<>'' then
   update public.product_variants set stock_quantity=stock_quantity-(item->>'quantity')::integer,updated_at=now() where id=(item->>'variant_id')::uuid;
  else
   update public.products set stock_quantity=stock_quantity-(item->>'quantity')::integer,updated_at=now() where id=(item->>'product_id')::uuid;
  end if;
 end loop;
 return jsonb_build_object('order_id',order_row.id,'order_number',order_row.order_number,'invoice_number',order_row.invoice_number,'created_at',order_row.created_at,'subtotal',order_row.subtotal,'grand_total',order_row.grand_total,'payment_status',order_row.payment_status,'status',order_row.status,'shipping_address',order_row.shipping_address,'email',order_row.email,'phone',order_row.phone,'customer_name',trim(p_customer->>'name'),'items',result_items,'payment_method','Cash on Delivery request');
end; $$;
revoke all on function public.create_store_order(jsonb,jsonb,text,jsonb) from public,anon,authenticated;
grant execute on function public.create_store_order(jsonb,jsonb,text,jsonb) to service_role;
