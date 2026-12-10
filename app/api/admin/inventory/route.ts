import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export const runtime = 'nodejs';

async function adminContext(req: Request) {
  const token = req.headers.get('authorization')?.replace(/^Bearer\s+/i, '');
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const secretKey = process.env.SUPABASE_SECRET_KEY;
  if (!token || !url || !publishableKey || !secretKey) throw new Error('Administrator sign-in required.');
  const auth = createClient(url, publishableKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await auth.auth.getUser(token);
  if (error || !data.user || data.user.app_metadata?.role !== 'admin') throw new Error('Administrator permission required.');
  return {
    db: createClient(url, secretKey, { auth: { persistSession: false, autoRefreshToken: false } }),
    user: data.user,
  };
}

function errorResponse(error: any) {
  const message = error?.message || 'Unable to process inventory.';
  const status = /sign-in/i.test(message) ? 401 : /permission/i.test(message) ? 403 : 400;
  return NextResponse.json({ error: message }, { status });
}

export async function GET(req: Request) {
  try {
    const { db } = await adminContext(req);
    const { searchParams } = new URL(req.url);
    const productId = searchParams.get('product_id');
    const limit = Math.min(200, Math.max(1, Number(searchParams.get('limit') || 100)));
    let query = db.from('inventory_movements')
      .select('id,product_id,quantity_delta,reason,reference_id,created_by,created_at,products(name,sku)')
      .order('created_at', { ascending: false })
      .limit(limit);
    if (productId) query = query.eq('product_id', productId);
    const { data, error } = await query;
    if (error) throw error;
    return NextResponse.json({ movements: data || [] }, {
      headers: { 'Cache-Control': 'private, no-store, max-age=0' },
    });
  } catch (error) { return errorResponse(error); }
}

export async function POST(req: Request) {
  try {
    const { db, user } = await adminContext(req);
    const body = await req.json();
    const productId = String(body.product_id || '');
    const delta = Number(body.quantity_delta);
    const reason = String(body.reason || 'admin_adjustment');
    const note = typeof body.note === 'string' ? body.note.trim().slice(0, 500) : '';
    if (!/^[0-9a-f-]{36}$/i.test(productId) || !Number.isSafeInteger(delta) || delta === 0) {
      return NextResponse.json({ error: 'Choose a product and enter a non-zero whole-number stock change.' }, { status: 400 });
    }
    if (!['admin_adjustment', 'restock', 'damaged', 'returned', 'correction'].includes(reason)) {
      return NextResponse.json({ error: 'Choose a valid inventory movement reason.' }, { status: 400 });
    }
    const { data, error } = await db.rpc('admin_adjust_inventory', {
      p_product_id: productId,
      p_quantity_delta: delta,
      p_reason: reason,
      p_reference_id: null,
      p_created_by: user.id,
      p_note: note || null,
    });
    if (error) throw error;
    const result = Array.isArray(data) ? data[0] : data;
    return NextResponse.json({ ok: true, inventory: result }, { status: 200 });
  } catch (error) { return errorResponse(error); }
}
