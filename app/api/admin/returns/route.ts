import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export const runtime = 'nodejs';

async function adminContext(req: Request) {
  const token = req.headers.get('authorization')?.replace(/^Bearer\s+/i, '');
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const secretKey = process.env.SUPABASE_SECRET_KEY;
  if (!token || !url || !publishableKey || !secretKey) {
    throw new Error('Administrator sign-in required.');
  }
  const auth = createClient(url, publishableKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await auth.auth.getUser(token);
  if (error || !data.user || data.user.app_metadata?.role !== 'admin') {
    throw new Error('Administrator permission required.');
  }
  const db = createClient(url, secretKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return { db, user: data.user };
}

function failure(error: any) {
  const message = error?.message || 'Unable to process return requests.';
  const status = /sign-in|required/i.test(message) ? 401 :
    /permission/i.test(message) ? 403 : 400;
  return NextResponse.json({ error: message }, { status });
}

export async function GET(req: Request) {
  try {
    const { db } = await adminContext(req);
    const { searchParams } = new URL(req.url);
    const status = searchParams.get('status');
    let query = db.from('return_requests')
      .select('id,order_id,user_id,request_type,reason,details,status,resolution_note,created_at,updated_at')
      .order('created_at', { ascending: false })
      .limit(500);
    if (status && status !== 'all') query = query.eq('status', status);
    const { data: requests, error } = await query;
    if (error) throw error;
    const orderIds = [...new Set((requests || []).map((item: any) => item.order_id))];
    const { data: orders, error: ordersError } = orderIds.length
      ? await db.from('orders')
          .select('id,order_number,customer_name,email,phone,grand_total,status,payment_status,payment_method,created_at,delivered_at')
          .in('id', orderIds)
      : { data: [], error: null };
    if (ordersError) throw ordersError;
    const orderMap = new Map((orders || []).map((order: any) => [order.id, order]));
    return NextResponse.json({
      requests: (requests || []).map((item: any) => ({
        ...item,
        order: orderMap.get(item.order_id) || null,
      })),
    }, { headers: { 'Cache-Control': 'private, no-store, max-age=0' } });
  } catch (error) { return failure(error); }
}

export async function PATCH(req: Request) {
  try {
    const { db, user } = await adminContext(req);
    const body = await req.json();
    const id = String(body.id || '');
    const status = String(body.status || '');
    const resolutionNote = String(body.resolution_note || '').trim();
    const allowed = ['approved', 'rejected', 'pickup_scheduled', 'received', 'exchanged', 'closed'];
    if (!/^[0-9a-f-]{36}$/i.test(id) || !allowed.includes(status)) {
      return NextResponse.json({ error: 'Choose a valid request and resolution status.' }, { status: 400 });
    }
    if (resolutionNote.length > 2000) {
      return NextResponse.json({ error: 'Resolution notes must be under 2,000 characters.' }, { status: 400 });
    }
    const { data: current, error: readError } = await db.from('return_requests')
      .select('id,order_id,request_type,status')
      .eq('id', id).maybeSingle();
    if (readError) throw readError;
    if (!current) return NextResponse.json({ error: 'Return request not found.' }, { status: 404 });

    const transitions: Record<string, string[]> = {
      requested: ['approved', 'rejected', 'closed'],
      approved: ['pickup_scheduled', 'received', 'rejected', 'closed'],
      pickup_scheduled: ['received', 'closed'],
      received: ['exchanged', 'closed'],
      rejected: ['closed'],
      exchanged: ['closed'],
      refunded: ['closed'],
      closed: [],
    };
    if (!transitions[current.status]?.includes(status)) {
      return NextResponse.json({
        error: 'This status change is not allowed from the current request state.',
      }, { status: 409 });
    }

    const now = new Date().toISOString();
    const { data, error } = await db.from('return_requests')
      .update({
        status,
        resolution_note: resolutionNote || null,
        updated_at: now,
      })
      .eq('id', id)
      .eq('status', current.status)
      .select('id,order_id,request_type,status,reason,resolution_note,created_at,updated_at')
      .maybeSingle();
    if (error) throw error;
    if (!data) return NextResponse.json({
      error: 'This request was updated by another administrator. Refresh and try again.',
    }, { status: 409 });

    const { error: auditError } = await db.from('admin_activity_log').insert({
      admin_user_id: user.id,
      action: 'return_request_' + status,
      entity_type: 'return_request',
      entity_id: id,
      details: {
        order_id: current.order_id,
        request_type: current.request_type,
        previous_status: current.status,
        new_status: status,
      },
    });
    return NextResponse.json({
      ok: true,
      request: data,
      ...(auditError
        ? { audit_warning: 'Return status was updated, but the activity log could not be saved.' }
        : {}),
    });
  } catch (error) { return failure(error); }
}
