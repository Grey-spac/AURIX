create or replace function public.create_store_order(
  p_customer jsonb,
  p_address jsonb,
  p_notes text,
  p_items jsonb,
  p_coupon_code text,
  p_auth_user_id uuid
)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $function$
declare
  v_user_email text;
  v_customer_email text;
  v_customer_phone text;
  v_customer_id uuid;
  v_existing_auth_user_id uuid;
  v_order_id uuid;
  v_existing_order_customer_id uuid;
  v_existing_order_customer_auth_id uuid;
  v_result jsonb;
begin
  if p_auth_user_id is null then
    raise exception 'A verified customer account is required to place an order';
  end if;

  select lower(trim(u.email))
    into v_user_email
    from auth.users u
   where u.id = p_auth_user_id;

  v_customer_email := lower(trim(coalesce(p_customer->>'email', '')));
  v_customer_phone := trim(coalesce(p_customer->>'phone', ''));

  if v_user_email is null or v_customer_email = '' or v_customer_phone = '' then
    raise exception 'Verified customer details are incomplete';
  end if;

  if v_user_email is distinct from v_customer_email then
    raise exception 'Checkout email does not match the signed-in account';
  end if;

  v_result := public.create_store_order(
    p_customer,
    p_address,
    p_notes,
    p_items,
    p_coupon_code
  );

  v_order_id := nullif(v_result->>'order_id', '')::uuid;
  if v_order_id is null then
    raise exception 'Order creation did not return an order reference';
  end if;

  perform pg_advisory_xact_lock(hashtext(v_customer_email), hashtext(v_customer_phone));

  select c.id, c.auth_user_id
    into v_customer_id, v_existing_auth_user_id
    from public.customers c
   where c.auth_user_id = p_auth_user_id
   limit 1
   for update;

  if v_customer_id is null then
    select c.id, c.auth_user_id
      into v_customer_id, v_existing_auth_user_id
      from public.customers c
     where c.email_normalized = v_customer_email
       and c.phone = v_customer_phone
     order by c.created_at asc
     limit 1
     for update;

    if v_customer_id is not null then
      if v_existing_auth_user_id is not null
         and v_existing_auth_user_id <> p_auth_user_id then
        raise exception 'This customer record is already linked to another account';
      end if;

      update public.customers
         set auth_user_id = p_auth_user_id,
             updated_at = now()
       where id = v_customer_id;
    else
      insert into public.customers (
        auth_user_id,
        full_name,
        email,
        phone
      )
      values (
        p_auth_user_id,
        trim(coalesce(p_customer->>'name', 'Customer')),
        v_customer_email,
        v_customer_phone
      )
      returning id into v_customer_id;
    end if;
  end if;

  select o.customer_id
    into v_existing_order_customer_id
    from public.orders o
   where o.id = v_order_id
   for update;

  if v_existing_order_customer_id is not null
     and v_existing_order_customer_id <> v_customer_id then
    select c.auth_user_id
      into v_existing_order_customer_auth_id
      from public.customers c
     where c.id = v_existing_order_customer_id;

    if v_existing_order_customer_auth_id is not null
       and v_existing_order_customer_auth_id <> p_auth_user_id then
      raise exception 'The created order is already associated with another customer account';
    end if;
  end if;

  update public.orders
     set customer_id = v_customer_id,
         user_id = p_auth_user_id,
         customer_name = trim(coalesce(p_customer->>'name', 'Customer'))
   where id = v_order_id;

  return v_result || jsonb_build_object(
    'customer_id', v_customer_id,
    'user_id', p_auth_user_id
  );
end;
$function$;

revoke all on function public.create_store_order(jsonb, jsonb, text, jsonb, text, uuid)
  from public, anon, authenticated;
grant execute on function public.create_store_order(jsonb, jsonb, text, jsonb, text, uuid)
  to service_role;
