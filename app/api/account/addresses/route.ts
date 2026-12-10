import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export const runtime = 'nodejs';

function clients() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const secretKey = process.env.SUPABASE_SECRET_KEY;
  if (!url || !publishableKey || !secretKey) throw new Error('Supabase server configuration is incomplete.');
  return {
    auth: createClient(url, publishableKey, { auth: { persistSession: false, autoRefreshToken: false } }),
    db: createClient(url, secretKey, { auth: { persistSession: false, autoRefreshToken: false } }),
  };
}

async function identity(req: Request) {
  const token = req.headers.get('authorization')?.replace(/^Bearer\s+/i, '');
  if (!token) throw new Error('Please sign in to manage your addresses.');
  const { auth, db } = clients();
  const { data, error } = await auth.auth.getUser(token);
  if (error || !data.user) throw new Error('Your session has expired. Please sign in again.');
  const { data: customer, error: customerError } = await db
    .from('customers').select('id').eq('auth_user_id', data.user.id).maybeSingle();
  if (customerError) throw customerError;
  return { user: data.user, db, customer };
}

const fields = 'id,recipient_name,phone,line1,line2,city,state,postal_code,country,is_default,created_at,updated_at';

function validate(body: any) {
  const address = {
    recipient_name: String(body.recipient_name || '').trim(),
    phone: String(body.phone || '').trim(),
    line1: String(body.line1 || '').trim(),
    line2: String(body.line2 || '').trim(),
    city: String(body.city || '').trim(),
    state: String(body.state || '').trim(),
    postal_code: String(body.postal_code || '').trim(),
    country: String(body.country || 'India').trim(),
    is_default: body.is_default === true,
  };
  if (address.recipient_name.length < 2 || address.recipient_name.length > 100) throw new Error('Enter a valid recipient name.');
  if (!/^\+?[0-9\s()-]{10,20}$/.test(address.phone)) throw new Error('Enter a valid phone number with country code.');
  if (address.line1.length < 3 || address.line1.length > 180) throw new Error('Enter a valid address line.');
  if (address.line2.length > 180 || address.city.length < 2 || address.city.length > 80) throw new Error('Check the area and city details.');
  if (address.state.length < 2 || address.state.length > 80) throw new Error('Enter a valid state.');
  if (!/^\d{6}$/.test(address.postal_code)) throw new Error('Enter a valid 6-digit PIN code.');
  if (address.country.length < 2 || address.country.length > 80) throw new Error('Enter a valid country.');
  return address;
}

function responseError(error: any) {
  const message = error?.message || 'Unable to complete your address request.';
  const status = /sign in|session has expired/i.test(message) ? 401 :
    /not found/i.test(message) ? 404 : 400;
  return NextResponse.json({ error: message }, { status });
}

export async function GET(req: Request) {
  try {
    const { db, customer } = await identity(req);
    if (!customer) return NextResponse.json({ addresses: [] });
    const { data, error } = await db.from('customer_addresses').select(fields)
      .eq('customer_id', customer.id)
      .order('is_default', { ascending: false })
      .order('created_at', { ascending: true });
    if (error) throw error;
    return NextResponse.json({ addresses: data || [] }, {
      headers: { 'Cache-Control': 'private, no-store, max-age=0' },
    });
  } catch (error) { return responseError(error); }
}

async function save(req: Request, update: boolean) {
  try {
    const { db, user, customer } = await identity(req);
    if (!customer) return NextResponse.json({ error: 'Save your profile first, then add a delivery address.' }, { status: 409 });
    const body = await req.json();
    const address = validate(body);
    const addressId = update ? String(body.id || '') : null;
    if (update && !/^[0-9a-f-]{36}$/i.test(addressId || '')) {
      return NextResponse.json({ error: 'A valid address is required.' }, { status: 400 });
    }
    const { data, error } = await db.rpc('save_customer_address', {
      p_auth_user_id: user.id,
      p_address_id: addressId,
      p_recipient_name: address.recipient_name,
      p_phone: address.phone,
      p_line1: address.line1,
      p_line2: address.line2 || null,
      p_city: address.city,
      p_state: address.state,
      p_postal_code: address.postal_code,
      p_country: address.country,
      p_is_default: address.is_default,
    });
    if (error) throw error;
    return NextResponse.json({ ok: true, id: data }, { status: update ? 200 : 201 });
  } catch (error) { return responseError(error); }
}

export async function POST(req: Request) { return save(req, false); }
export async function PUT(req: Request) { return save(req, true); }

export async function DELETE(req: Request) {
  try {
    const { db, user, customer } = await identity(req);
    if (!customer) return NextResponse.json({ error: 'Customer account was not found.' }, { status: 404 });
    const body = await req.json();
    const id = String(body.id || '');
    if (!/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.json({ error: 'A valid address is required.' }, { status: 400 });
    const { error } = await db.rpc('delete_customer_address', {
      p_auth_user_id: user.id,
      p_address_id: id,
    });
    if (error) throw error;
    return NextResponse.json({ ok: true });
  } catch (error) { return responseError(error); }
}
