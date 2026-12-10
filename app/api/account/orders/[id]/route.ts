import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export const runtime = 'nodejs';

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const token = req.headers.get('authorization')?.replace(/^Bearer\s+/i, '');
    if (!token) return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    const secretKey = process.env.SUPABASE_SECRET_KEY;
    if (!url || !publishableKey || !secretKey) throw new Error('Server configuration incomplete.');

    const auth = createClient(url, publishableKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: userData, error: authError } = await auth.auth.getUser(token);
    if (authError || !userData.user) return NextResponse.json({ error: 'Your session has expired.' }, { status: 401 });

    const { id } = await params;
    if (!/^[0-9a-f-]{20,}$/i.test(id)) return NextResponse.json({ error: 'Invalid order reference.' }, { status: 400 });

    const db = createClient(url, secretKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: customer, error: customerError } = await db.from('customers')
      .select('id').eq('auth_user_id', userData.user.id).maybeSingle();
    if (customerError) throw customerError;
    if (!customer) return NextResponse.json({ error: 'Order not found.' }, { status: 404 });

    const { data: order, error: orderError } = await db.from('orders')
      .select('id,order_number,invoice_number,status,payment_status,payment_method,subtotal,discount_total,shipping_total,grand_total,currency,customer_name,email,phone,billing_address,shipping_address,created_at,packed_at,shipped_at,delivered_at,tracking_number,courier_name')
      .eq('id', id).eq('customer_id', customer.id).maybeSingle();
    if (orderError) throw orderError;
    if (!order) return NextResponse.json({ error: 'Order not found.' }, { status: 404 });

    const [itemsResult, shipmentsResult, returnsResult] = await Promise.all([
      db.from('order_items').select('*').eq('order_id', id),
      db.from('shipments').select('id,courier,tracking_number,tracking_url,status,shipped_at,delivered_at,created_at')
        .eq('order_id', id).order('created_at', { ascending: false }),
      db.from('return_requests').select('id,request_type,reason,details,status,resolution_note,created_at,updated_at')
        .eq('order_id', id).eq('user_id', userData.user.id).order('created_at', { ascending: false }),
    ]);
    if (itemsResult.error) throw itemsResult.error;
    if (shipmentsResult.error) throw shipmentsResult.error;
    if (returnsResult.error) throw returnsResult.error;

    return NextResponse.json({
      order,
      items: itemsResult.data || [],
      shipments: shipmentsResult.data || [],
      returnRequests: returnsResult.data || [],
    }, { headers: { 'Cache-Control': 'private, no-store, max-age=0' } });
  } catch (error: any) {
    return NextResponse.json({ error: error?.message || 'Unable to load order.' }, { status: 500 });
  }
}
