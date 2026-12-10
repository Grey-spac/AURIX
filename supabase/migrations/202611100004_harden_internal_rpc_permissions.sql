-- Restrict internal SECURITY DEFINER helpers to trusted server-side execution.
begin;
revoke all on function public.next_invoice_number() from public, anon, authenticated;
grant execute on function public.next_invoice_number() to service_role;

revoke all on function public.notify_customer_order_event() from public, anon, authenticated;
revoke all on function public.rls_auto_enable() from public, anon, authenticated;
commit;
