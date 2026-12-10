-- AURIX Accounting & Finance foundation.
-- Additive and re-runnable. Historical costs are intentionally left NULL.
begin;
alter table public.order_items add column if not exists unit_cost_snapshot numeric(12,2), add column if not exists cost_snapshot_at timestamptz;
create table if not exists public.finance_expense_categories (
 id uuid primary key default gen_random_uuid(), name text not null unique,
 is_active boolean not null default true, created_at timestamptz not null default now()
);
insert into public.finance_expense_categories(name) values
 ('Advertising'),('Packaging'),('Shipping'),('Software'),('Operations'),('Rent & Utilities'),('Professional Fees'),('Other')
on conflict(name) do nothing;
create table if not exists public.finance_expenses (
 id uuid primary key default gen_random_uuid(), expense_date date not null default current_date,
 category_id uuid references public.finance_expense_categories(id) on delete set null,
 category_name text not null, description text not null, vendor text,
 amount numeric(12,2) not null check(amount>0),
 tax_amount numeric(12,2) not null default 0 check(tax_amount>=0 and tax_amount<=amount),
 currency text not null default 'INR' check(currency='INR'), payment_method text,
 reference_number text, notes text,
 status text not null default 'recorded' check(status in ('recorded','void')),
 created_by uuid references auth.users(id) on delete set null,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.finance_gateway_fees (
 id uuid primary key default gen_random_uuid(),
 payment_id uuid references public.payments(id) on delete set null,
 order_id uuid references public.orders(id) on delete set null,
 provider text not null, settlement_reference text,
 gross_amount numeric(12,2) not null default 0 check(gross_amount>=0),
 fee_amount numeric(12,2) not null check(fee_amount>=0),
 fee_tax_amount numeric(12,2) not null default 0 check(fee_tax_amount>=0),
 settled_at timestamptz, status text not null default 'pending' check(status in ('pending','settled','reconciled')),
 created_at timestamptz not null default now(),
 unique(provider,settlement_reference,payment_id)
);
create table if not exists public.finance_tax_entries (
 id uuid primary key default gen_random_uuid(),
 order_id uuid references public.orders(id) on delete set null, invoice_number text,
 tax_type text not null, taxable_amount numeric(12,2) not null check(taxable_amount>=0),
 tax_rate numeric(7,3) not null check(tax_rate>=0), tax_amount numeric(12,2) not null check(tax_amount>=0),
 place_of_supply text, source text not null default 'manual' check(source in ('manual','order','provider_import')),
 filing_status text not null default 'unreviewed' check(filing_status in ('unreviewed','reviewed','filed','paid')),
 created_at timestamptz not null default now()
);
create table if not exists public.finance_audit_log (
 id uuid primary key default gen_random_uuid(), actor_id uuid references auth.users(id) on delete set null,
 action text not null, entity_type text not null, entity_id uuid,
 details jsonb not null default '{}'::jsonb, created_at timestamptz not null default now()
);
alter table public.finance_expense_categories enable row level security;
alter table public.finance_expenses enable row level security;
alter table public.finance_gateway_fees enable row level security;
alter table public.finance_tax_entries enable row level security;
alter table public.finance_audit_log enable row level security;
do $$ declare t text; begin
 foreach t in array array['finance_expense_categories','finance_expenses','finance_gateway_fees','finance_tax_entries','finance_audit_log'] loop
  execute format('drop policy if exists %I on public.%I',t||'_admin_all',t);
  execute format('create policy %I on public.%I for all to authenticated using (public.is_store_admin()) with check (public.is_store_admin())',t||'_admin_all',t);
 end loop;
end $$;
create index if not exists finance_expenses_date_status_idx on public.finance_expenses(expense_date desc,status);
create index if not exists finance_gateway_fees_order_idx on public.finance_gateway_fees(order_id);
create index if not exists finance_tax_entries_order_idx on public.finance_tax_entries(order_id);
create index if not exists finance_audit_created_idx on public.finance_audit_log(created_at desc);
create index if not exists order_items_cost_snapshot_idx on public.order_items(cost_snapshot_at) where unit_cost_snapshot is not null;

-- The RPC reads cost_price from the locked database product row; browser input is never trusted.
create or replace function public.create_store_order(p_customer jsonb,p_address jsonb,p_notes text,p_items jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 item jsonb; product_row record; qty integer; subtotal_value numeric(12,2):=0;
 invoice_value text; order_row public.orders%rowtype; line_value numeric(12,2);
 result_items jsonb:='[]'::jsonb; item_count integer;
begin
 if jsonb_typeof(p_items)<>'array' then raise exception 'Cart items are invalid'; end if;
 item_count:=jsonb_array_length(p_items);
 if item_count<1 or item_count>30 then raise exception 'Cart must contain between 1 and 30 products'; end if;
 if coalesce(p_customer->>'name','')='' or coalesce(p_customer->>'email','')='' or coalesce(p_customer->>'phone','')='' then raise exception 'Customer details are incomplete'; end if;
 if coalesce(p_address->>'line1','')='' or coalesce(p_address->>'city','')='' or coalesce(p_address->>'state','')='' or coalesce(p_address->>'postal_code','') !~ '^\d{6}$' then raise exception 'Delivery address is incomplete'; end if;
 for item in select value from jsonb_array_elements(p_items) loop
  qty:=coalesce((item->>'quantity')::integer,0);
  if qty<1 or qty>20 then raise exception 'Invalid product quantity'; end if;
  select id,name,slug,sku,price,cost_price,stock_quantity,status into product_row from public.products where slug=item->>'slug' for update;
  if not found or product_row.status<>'active' then raise exception 'Product % is unavailable',item->>'slug'; end if;
  if product_row.stock_quantity<qty then raise exception 'Insufficient stock for %',product_row.name; end if;
  line_value:=product_row.price*qty; subtotal_value:=subtotal_value+line_value;
  result_items:=result_items||jsonb_build_array(jsonb_build_object(
   'product_id',product_row.id,'product_name',product_row.name,'sku',product_row.sku,
   'quantity',qty,'unit_price',product_row.price,'line_total',line_value,'unit_cost_snapshot',product_row.cost_price));
 end loop;
 invoice_value:=public.next_invoice_number();
 insert into public.orders(invoice_number,payment_method,email,phone,status,payment_status,subtotal,discount_total,shipping_total,grand_total,currency,shipping_address,notes)
 values(invoice_value,'cod',lower(trim(p_customer->>'email')),trim(p_customer->>'phone'),'pending','pending',subtotal_value,0,0,subtotal_value,'INR',p_address||jsonb_build_object('recipient_name',trim(p_customer->>'name')),left(coalesce(p_notes,''),1000))
 returning * into order_row;
 for item in select value from jsonb_array_elements(result_items) loop
  insert into public.order_items(order_id,product_id,product_name,sku,quantity,unit_price,line_total,unit_cost_snapshot,cost_snapshot_at)
  values(order_row.id,(item->>'product_id')::uuid,item->>'product_name',item->>'sku',(item->>'quantity')::integer,
   (item->>'unit_price')::numeric,(item->>'line_total')::numeric,nullif(item->>'unit_cost_snapshot','null')::numeric,
   case when item->>'unit_cost_snapshot' is null or item->>'unit_cost_snapshot'='null' then null else now() end);
  update public.products set stock_quantity=stock_quantity-(item->>'quantity')::integer,updated_at=now() where id=(item->>'product_id')::uuid;
 end loop;
 return jsonb_build_object('order_id',order_row.id,'order_number',order_row.order_number,'invoice_number',order_row.invoice_number,
  'created_at',order_row.created_at,'subtotal',order_row.subtotal,'grand_total',order_row.grand_total,
  'payment_status',order_row.payment_status,'status',order_row.status,'shipping_address',order_row.shipping_address,
  'email',order_row.email,'phone',order_row.phone,'customer_name',trim(p_customer->>'name'),
  'items',result_items,'payment_method','Cash on Delivery request');
end;
$$;
revoke all on function public.create_store_order(jsonb,jsonb,text,jsonb) from public,anon,authenticated;
grant execute on function public.create_store_order(jsonb,jsonb,text,jsonb) to service_role;
commit;
notify pgrst,'reload schema';
