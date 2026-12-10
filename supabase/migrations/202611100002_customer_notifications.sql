-- AURIX customer notification centre: order lifecycle notifications.
begin;
create table if not exists public.customer_notifications (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 type text not null default 'general' check(type in ('order_placed','order_status','payment','offer','general')),
 title text not null,
 message text not null,
 href text not null default '/account/orders',
 data jsonb not null default '{}'::jsonb,
 read_at timestamptz,
 created_at timestamptz not null default now()
);
create index if not exists customer_notifications_user_created_idx
 on public.customer_notifications(user_id,created_at desc);
create index if not exists customer_notifications_unread_idx
 on public.customer_notifications(user_id,created_at desc) where read_at is null;
alter table public.customer_notifications enable row level security;
drop policy if exists "users read own notifications" on public.customer_notifications;
create policy "users read own notifications" on public.customer_notifications
 for select to authenticated using(user_id=auth.uid());
drop policy if exists "users update own notifications" on public.customer_notifications;
create policy "users update own notifications" on public.customer_notifications
 for update to authenticated using(user_id=auth.uid()) with check(user_id=auth.uid());
revoke all on public.customer_notifications from anon,authenticated;
grant select,update on public.customer_notifications to authenticated;

create or replace function public.notify_customer_order_event()
returns trigger language plpgsql security definer set search_path=''
as $$
declare recipient uuid; heading text; body text; kind text; target text;
begin
 select u.id into recipient from auth.users u
 where lower(u.email)=lower(coalesce(new.email,'')) limit 1;
 if recipient is null then return new; end if;
 if tg_op='INSERT' then
  kind:='order_placed'; heading:='Order placed successfully';
  body:='Your order '||coalesce(new.order_number,'')||' has been received. We will keep you updated.';
 else
  if old.status is not distinct from new.status and old.payment_status is not distinct from new.payment_status then return new; end if;
  kind:=case when old.payment_status is distinct from new.payment_status then 'payment' else 'order_status' end;
  heading:=case when kind='payment' then 'Payment update' else 'Order status updated' end;
  body:='Order '||coalesce(new.order_number,'')||' is now '||
   replace(coalesce(new.status,'updated'),'_',' ')||
   case when new.payment_status is distinct from old.payment_status then '. Payment: '||replace(coalesce(new.payment_status,'updated'),'_',' ') else '' end||'.';
 end if;
 target:='/account/orders';
 insert into public.customer_notifications(user_id,type,title,message,href,data)
 values(recipient,kind,heading,body,target,jsonb_build_object('order_id',new.id,'order_number',new.order_number,'status',new.status,'payment_status',new.payment_status));
 return new;
end $$;
drop trigger if exists customer_order_created_notification on public.orders;
create trigger customer_order_created_notification after insert on public.orders
 for each row execute function public.notify_customer_order_event();
drop trigger if exists customer_order_updated_notification on public.orders;
create trigger customer_order_updated_notification after update of status,payment_status on public.orders
 for each row execute function public.notify_customer_order_event();
commit;
