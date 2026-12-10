with candidates as (
  select
    o.id as order_id,
    old_c.id as old_customer_id,
    linked_c.id as linked_customer_id,
    u.id as auth_user_id
  from public.orders o
  join public.customers old_c
    on old_c.id = o.customer_id
   and old_c.auth_user_id is null
  join auth.users u
    on lower(trim(u.email)) = lower(trim(o.email))
   and u.email_confirmed_at is not null
  join public.customers linked_c
    on linked_c.auth_user_id = u.id
  where o.user_id is null
    and lower(trim(old_c.email)) = lower(trim(o.email))
    and (
      select count(*)
      from auth.users u2
      where lower(trim(u2.email)) = lower(trim(o.email))
    ) = 1
    and (
      select count(*)
      from public.customers c2
      where c2.auth_user_id = u.id
    ) = 1
)
update public.orders o
   set user_id = candidates.auth_user_id,
       customer_id = candidates.linked_customer_id
  from candidates
 where o.id = candidates.order_id
   and o.customer_id = candidates.old_customer_id
   and o.user_id is null;
