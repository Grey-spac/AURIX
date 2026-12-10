import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
export const runtime = 'nodejs';

async function context(req: Request) {
  const token = req.headers.get('authorization')?.replace(/^Bearer\s+/i, '');
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const pub = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!token || !url || !pub || !secret) throw new Error('Administrator sign-in required.');
  const auth = createClient(url, pub, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await auth.auth.getUser(token);
  if (error || !data.user || data.user.app_metadata?.role !== 'admin') throw new Error('Administrator permission required.');
  return { db: createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } }), user: data.user };
}
function fail(error: any) {
  const message = error?.message || 'Unable to manage shipments.';
  return NextResponse.json({ error: message }, { status: /sign-in/i.test(message) ? 401 : /permission/i.test(message) ? 403 : 400 });
}
const statuses = ['pending','picked_up','in_transit','out_for_delivery','delivered','exception','returned'];
const orderStatus: Record<string,string> = { pending:'packed', picked_up:'shipped', in_transit:'shipped', out_for_delivery:'out_for_delivery', delivered:'delivered', exception:'shipped', returned:'returned' };

export async function GET(req: Request) {
  try {
    const { db } = await context(req);
    const { data, error } = await db.from('orders')
      .select('id,order_number,email,customer_name,phone,status,shipping_address,created_at,tracking_number,courier_name,shipped_at,delivered_at')
      .is('archived_at', null).order('created_at', { ascending: false }).limit(300);
    if (error) throw error;
    const ids = (data || []).map((o: any) => o.id);
    const shipments = ids.length ? await db.from('shipments')
      .select('id,order_id,courier,tracking_number,tracking_url,status,shipping_label_url,shipped_at,delivered_at,metadata,created_at')
      .in('order_id', ids).order('created_at', { ascending: false }) : { data: [], error: null };
    if (shipments.error) throw shipments.error;
    const latest = new Map<string, any>();
    for (const item of shipments.data || []) if (!latest.has(item.order_id)) latest.set(item.order_id, item);
    return NextResponse.json({ orders: (data || []).map((o: any) => ({ ...o, shipment: latest.get(o.id) || null })) },
      { headers: { 'Cache-Control': 'private, no-store, max-age=0' } });
  } catch (error) { return fail(error); }
}

export async function POST(req: Request) {
  try {
    const { db, user } = await context(req);
    const body = await req.json();
    const orderId = String(body.order_id || '');
    const courier = String(body.courier || '').trim().slice(0,120);
    const trackingNumber = String(body.tracking_number || '').trim().slice(0,160);
    const trackingUrl = String(body.tracking_url || '').trim();
    const status = String(body.status || 'pending');
    const note = String(body.note || '').trim().slice(0,1000);
    if (!/^[0-9a-f-]{36}$/i.test(orderId)) return NextResponse.json({ error: 'Choose a valid order.' }, { status: 400 });
    if (!statuses.includes(status)) return NextResponse.json({ error: 'Choose a valid shipment status.' }, { status: 400 });
    if (trackingUrl && (!/^https:\/\//i.test(trackingUrl) || trackingUrl.length > 1000)) return NextResponse.json({ error: 'Tracking URL must be a valid HTTPS URL.' }, { status: 400 });
    const { data: order, error: orderError } = await db.from('orders').select('id,status,order_number').eq('id', orderId).is('archived_at', null).maybeSingle();
    if (orderError) throw orderError;
    if (!order) return NextResponse.json({ error: 'Order not found.' }, { status: 404 });
    const { data: existing, error: existingError } = await db.from('shipments').select('id').eq('order_id', orderId).order('created_at', { ascending: false }).limit(1).maybeSingle();
    if (existingError) throw existingError;
    const now = new Date().toISOString();
    const payload: any = { courier: courier || null, tracking_number: trackingNumber || null, tracking_url: trackingUrl || null, status, metadata: { admin_note: note || null, updated_by: user.id } };
    if (['picked_up','in_transit','out_for_delivery','delivered'].includes(status)) payload.shipped_at = now;
    if (status === 'delivered') payload.delivered_at = now;
    const write = existing
      ? await db.from('shipments').update(payload).eq('id', existing.id).select('*').single()
      : await db.from('shipments').insert({ ...payload, order_id: orderId }).select('*').single();
    if (write.error) throw write.error;
    const nextOrderStatus = orderStatus[status];
    const orderPatch: any = { status: nextOrderStatus, updated_at: now };
    if (['picked_up','in_transit','out_for_delivery','delivered'].includes(status)) orderPatch.shipped_at = now;
    if (status === 'delivered') orderPatch.delivered_at = now;
    if (trackingNumber) orderPatch.tracking_number = trackingNumber;
    if (courier) orderPatch.courier_name = courier;
    const warnings: string[] = [];
    const updated = await db.from('orders').update(orderPatch).eq('id', orderId);
    if (updated.error) warnings.push('Shipment saved, but the order status could not be synchronized.');
    const event = await db.from('order_events').insert({ order_id: orderId, event_type: 'shipment_' + status, note: note || ('Shipment status updated to ' + status.replace(/_/g,' ')), metadata: { courier, tracking_number: trackingNumber, tracking_url: trackingUrl }, created_by: user.id });
    if (event.error) warnings.push('Shipment saved, but the order timeline event could not be recorded.');
    const audit = await db.from('admin_activity_log').insert({ admin_user_id: user.id, action: 'shipment_' + status, entity_type: 'order', entity_id: orderId, details: { courier, tracking_number: trackingNumber } });
    if (audit.error) warnings.push('Shipment saved, but the admin activity log could not be saved.');
    return NextResponse.json({
      ok: true,
      shipment: write.data,
      ...(warnings.length ? { warnings } : {}),
    });
  } catch (error) { return fail(error); }
}
