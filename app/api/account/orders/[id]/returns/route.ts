import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export const runtime = 'nodejs';

function clients() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const secretKey = process.env.SUPABASE_SECRET_KEY;
  if (!url || !publishableKey || !secretKey) throw new Error('Server configuration incomplete.');
  return {
    auth: createClient(url, publishableKey, { auth: { persistSession: false, autoRefreshToken: false } }),
    db: createClient(url, secretKey, { auth: { persistSession: false, autoRefreshToken: false } }),
  };
}

async function context(req: Request, orderId: string) {
  const token = req.headers.get('authorization')?.replace(/^Bearer\s+/i, '');
  if (!token) throw new Error('Sign in required.');
  if (!/^[0-9a-f-]{20,}$/i.test(orderId)) throw new Error('Invalid order reference.');
  const { auth, db } = clients();
  const { data, error } = await auth.auth.getUser(token);
  if (error || !data.user) throw new Error('Your session has expired.');
  const { data: customer, error: customerError } = await db.from('customers')
    .select('id').eq('auth_user_id', data.user.id).maybeSingle();
  if (customerError) throw customerError;
  if (!customer) throw new Error('Order not found.');
  const { data: order, error: orderError } = await db.from('orders')
    .select('id,status,delivered_at,customer_id').eq('id', orderId).eq('customer_id', customer.id).maybeSingle();
  if (orderError) throw orderError;
  if (!order) throw new Error('Order not found.');
  return { user: data.user, db, order };
}

function fail(error: any) {
  const message = error?.message || 'Unable to process your return request.';
  const status = /sign in|session has expired/i.test(message) ? 401 : /not found/i.test(message) ? 404 : 400;
  return NextResponse.json({ error: message }, { status });
}

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const { db, user } = await context(req, id);
    const { data, error } = await db.from('return_requests')
      .select('id,request_type,reason,details,status,resolution_note,created_at,updated_at')
      .eq('order_id', id).eq('user_id', user.id).order('created_at', { ascending: false });
    if (error) throw error;
    return NextResponse.json({ requests: data || [] }, { headers: { 'Cache-Control': 'private, no-store, max-age=0' } });
  } catch (error) { return fail(error); }
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const { db, user, order } = await context(req, id);
    if (order.status !== 'delivered') {
      return NextResponse.json({ error: 'A return or exchange can be requested after delivery is confirmed.' }, { status: 409 });
    }
    const body = await req.json();
    const requestType = String(body.request_type || 'return');
    const reason = String(body.reason || '').trim();
    const details = String(body.details || '').trim();
    if (!['return', 'exchange', 'refund'].includes(requestType)) {
      return NextResponse.json({ error: 'Choose a valid request type.' }, { status: 400 });
    }
    if (reason.length < 3 || reason.length > 120 || details.length > 2000) {
      return NextResponse.json({ error: 'Choose a reason and keep additional details under 2,000 characters.' }, { status: 400 });
    }

    const activeStatuses = ['requested', 'approved', 'pickup_scheduled', 'received'];
    const { data: active, error: activeError } = await db.from('return_requests')
      .select('id,status').eq('order_id', id).eq('user_id', user.id).in('status', activeStatuses).limit(1);
    if (activeError) throw activeError;
    if (active?.length) {
      return NextResponse.json({ error: 'There is already an active return or exchange request for this order.' }, { status: 409 });
    }

    const { data, error } = await db.from('return_requests').insert({
      order_id: id, user_id: user.id, request_type: requestType,
      reason, details: details || null, status: 'requested',
    }).select('id,request_type,reason,details,status,created_at').single();
    if (error) throw error;
    return NextResponse.json({ ok: true, request: data }, { status: 201 });
  } catch (error) { return fail(error); }
}
