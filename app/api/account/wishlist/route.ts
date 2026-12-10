import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export const runtime = 'nodejs';
const privateHeaders={'Cache-Control':'private, no-store, max-age=0'};
const privateJson=(body:any,init:any={})=>NextResponse.json(body,{...init,headers:{...privateHeaders,...init.headers}});

function getUserClient(token: string) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) throw new Error('Supabase server configuration is incomplete.');
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: `Bearer ${token}` } },
  });
}

async function getIdentity(req: Request) {
  const token = req.headers.get('authorization')?.replace(/^Bearer\s+/i, '');
  if (!token) return { error: 'Please sign in to use your wishlist.' as const };
  const client = getUserClient(token);
  const { data, error } = await client.auth.getUser(token);
  if (error || !data.user) return { error: 'Your session has expired. Please sign in again.' as const };
  return { client, user: data.user };
}

export async function GET(req: Request) {
  try {
    const identity = await getIdentity(req);
    if ('error' in identity) return privateJson({ error: identity.error }, { status: 401 });
    const { data: saved, error } = await identity.client
      .from('wishlist_items').select('product_id, created_at')
      .eq('user_id', identity.user.id).order('created_at', { ascending: false });
    if (error) throw error;
    const ids = (saved || []).map((row) => row.product_id);
    if (!ids.length) return privateJson({ items: [] });
    const { data: products, error: productError } = await identity.client
      .from('products')
      .select('id,name,slug,price,compare_at_price,images,short_description,stock_quantity,availability_status,category:categories(name)')
      .in('id', ids).eq('status', 'active').eq('is_visible', true);
    if (productError) throw productError;
    const byId = new Map((products || []).map((product) => [product.id, product]));
    const items = (saved || []).flatMap((row) => {
      const product = byId.get(row.product_id);
      return product ? [{ product_id: row.product_id, created_at: row.created_at, product }] : [];
    });
    return privateJson({ items });
  } catch (error: any) {
    return privateJson({ error: error?.message || 'Unable to load wishlist.' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const identity = await getIdentity(req);
    if ('error' in identity) return privateJson({ error: identity.error }, { status: 401 });
    const body = await req.json();
    let productQuery = identity.client.from('products').select('id')
      .eq('status', 'active').eq('is_visible', true);
    if (typeof body.product_id === 'string' && /^[0-9a-f-]{36}$/i.test(body.product_id)) {
      productQuery = productQuery.eq('id', body.product_id);
    } else if (typeof body.slug === 'string' && body.slug.trim()) {
      productQuery = productQuery.eq('slug', body.slug.trim());
    } else {
      return privateJson({ error: 'A valid product is required.' }, { status: 400 });
    }
    const { data: product, error: productError } = await productQuery.maybeSingle();
    if (productError) throw productError;
    if (!product) return privateJson({ error: 'This product is not available.' }, { status: 404 });
    const { error } = await identity.client.from('wishlist_items')
      .upsert({ user_id: identity.user.id, product_id: product.id },
        { onConflict: 'user_id,product_id', ignoreDuplicates: true });
    if (error) throw error;
    return privateJson({ ok: true, product_id: product.id }, { status: 201 });
  } catch (error: any) {
    return privateJson({ error: error?.message || 'Unable to save wishlist item.' }, { status: 400 });
  }
}

export async function DELETE(req: Request) {
  try {
    const identity = await getIdentity(req);
    if ('error' in identity) return privateJson({ error: identity.error }, { status: 401 });
    const body = await req.json();
    let productId = typeof body.product_id === 'string' ? body.product_id : '';
    if (!/^[0-9a-f-]{36}$/i.test(productId) && typeof body.slug === 'string' && body.slug.trim()) {
      const { data: product, error: productError } = await identity.client.from('products')
        .select('id').eq('slug', body.slug.trim()).maybeSingle();
      if (productError) throw productError;
      productId = product?.id || '';
    }
    if (!/^[0-9a-f-]{36}$/i.test(productId)) {
      return privateJson({ error: 'A valid wishlist item is required.' }, { status: 400 });
    }
    const { error } = await identity.client.from('wishlist_items')
      .delete().eq('user_id', identity.user.id).eq('product_id', productId);
    if (error) throw error;
    return privateJson({ ok: true, product_id: productId });
  } catch (error: any) {
    return privateJson({ error: error?.message || 'Unable to remove wishlist item.' }, { status: 400 });
  }
}
