-- AURIX customer address book with transaction-safe default handling.
begin;
create or replace function public.save_customer_address(
 p_auth_user_id uuid,p_address_id uuid,p_recipient_name text,p_phone text,p_line1 text,
 p_line2 text,p_city text,p_state text,p_postal_code text,p_country text,p_is_default boolean
) returns uuid language plpgsql security definer set search_path=public,pg_temp as $$
declare v_customer_id uuid; v_address_id uuid; v_has_address boolean;
begin
 select id into v_customer_id from public.customers where auth_user_id=p_auth_user_id for update;
 if v_customer_id is null then raise exception 'Customer account was not found.'; end if;
 if length(trim(coalesce(p_recipient_name,'')))<2 or length(trim(coalesce(p_phone,'')))<10
 or length(trim(coalesce(p_line1,'')))<3 or length(trim(coalesce(p_city,'')))<2
 or length(trim(coalesce(p_state,'')))<2 or coalesce(p_postal_code,'') !~ '^\d{6}$'
 then raise exception 'Please provide complete and valid delivery details.'; end if;
 select exists(select 1 from public.customer_addresses where customer_id=v_customer_id) into v_has_address;
 if p_address_id is not null then
  update public.customer_addresses set recipient_name=trim(p_recipient_name),phone=trim(p_phone),
   line1=trim(p_line1),line2=nullif(trim(coalesce(p_line2,'')),''),city=trim(p_city),state=trim(p_state),
   postal_code=p_postal_code,country=coalesce(nullif(trim(p_country),''),'India'),
   is_default=coalesce(p_is_default,false),updated_at=now()
  where id=p_address_id and customer_id=v_customer_id returning id into v_address_id;
  if v_address_id is null then raise exception 'Address not found.'; end if;
 else
  insert into public.customer_addresses(customer_id,address_type,recipient_name,phone,line1,line2,city,state,postal_code,country,is_default)
  values(v_customer_id,'both',trim(p_recipient_name),trim(p_phone),trim(p_line1),nullif(trim(coalesce(p_line2,'')),''),
   trim(p_city),trim(p_state),p_postal_code,coalesce(nullif(trim(p_country),''),'India'),coalesce(p_is_default,false) or not v_has_address)
  returning id into v_address_id;
 end if;
 if coalesce(p_is_default,false) then
  update public.customer_addresses set is_default=(id=v_address_id),updated_at=now() where customer_id=v_customer_id;
 elsif not exists(select 1 from public.customer_addresses where customer_id=v_customer_id and is_default=true) then
  update public.customer_addresses set is_default=true,updated_at=now()
  where id=(select id from public.customer_addresses where customer_id=v_customer_id order by created_at,id limit 1);
 end if;
 return v_address_id;
end; $$;
create or replace function public.delete_customer_address(p_auth_user_id uuid,p_address_id uuid)
returns boolean language plpgsql security definer set search_path=public,pg_temp as $$
declare v_customer_id uuid; v_was_default boolean;
begin
 select id into v_customer_id from public.customers where auth_user_id=p_auth_user_id for update;
 if v_customer_id is null then raise exception 'Customer account was not found.'; end if;
 delete from public.customer_addresses where id=p_address_id and customer_id=v_customer_id returning is_default into v_was_default;
 if not found then raise exception 'Address not found.'; end if;
 if coalesce(v_was_default,false) then
  update public.customer_addresses set is_default=true,updated_at=now()
  where id=(select id from public.customer_addresses where customer_id=v_customer_id order by created_at,id limit 1);
 end if;
 return true;
end; $$;
revoke all on function public.save_customer_address(uuid,uuid,text,text,text,text,text,text,text,text,boolean) from public,anon,authenticated;
revoke all on function public.delete_customer_address(uuid,uuid) from public,anon,authenticated;
grant execute on function public.save_customer_address(uuid,uuid,text,text,text,text,text,text,text,text,boolean) to service_role;
grant execute on function public.delete_customer_address(uuid,uuid) to service_role;
commit;
