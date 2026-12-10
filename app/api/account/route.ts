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
  if (!token) throw new Error('Please sign in to continue.');
  const { auth, db } = clients();
  const { data, error } = await auth.auth.getUser(token);
  if (error || !data.user) throw new Error('Your session has expired. Please sign in again.');
  return { user: data.user, db };
}

export async function GET(req: Request) {
  try {
    const { user, db } = await identity(req);
    const [{ data: profile, error: profileError }, { data: customer, error: customerError }] = await Promise.all([
      db.from('profiles').select('full_name,phone,avatar_url').eq('id', user.id).maybeSingle(),
      db.from('customers').select('id,full_name,email,phone').eq('auth_user_id', user.id).maybeSingle(),
    ]);
    if (profileError) throw profileError;
    if (customerError) throw customerError;
    const { data: optionalProfile, error: optionalProfileError } = await db.from('profiles').select('date_of_birth,gender,interests,personalization_consent,location_city,location_state,location_country').eq('id', user.id).maybeSingle();
    const profileEnhancementsAvailable = !optionalProfileError;
    if (optionalProfileError && !['42703','PGRST204','PGRST205'].includes(optionalProfileError.code || '')) throw optionalProfileError;
    let addresses: any[] = [];
    if (customer) {
      const { data, error } = await db.from('customer_addresses')
        .select('id,recipient_name,phone,line1,line2,city,state,postal_code,country,is_default')
        .eq('customer_id', customer.id)
        .order('is_default', { ascending: false })
        .order('created_at', { ascending: true });
      if (error) throw error;
      addresses = data || [];
    }
    return NextResponse.json({ profile: { ...(profile || {}), ...(optionalProfile || {}) }, customer: customer || {}, addresses, email: user.email, profileEnhancementsAvailable }, {
      headers: { 'Cache-Control': 'private, no-store, max-age=0' },
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Unable to load account.' }, { status: 401 });
  }
}

export async function PUT(req: Request) {
  try {
    const { user, db } = await identity(req);
    const body = await req.json();
    const name = String(body.name || '').trim();
    const phone = String(body.phone || '').trim();
    const dateOfBirth = body.dateOfBirth ? String(body.dateOfBirth) : null;
    const gender = body.gender ? String(body.gender) : null;
    const allowedInterests = ['Fashion','Electronics','Home & Living','Kitchen','Beauty & Care','Fitness','Books','Accessories'];
    const interests = Array.isArray(body.interests) ? [...new Set(body.interests.map((x:any)=>String(x).trim()).filter((x:string)=>allowedInterests.includes(x)))].slice(0,8) : [];
    const personalizationConsent = body.personalizationConsent === true;
    if (name.length < 2 || name.length > 100 || !/^\+?[0-9\s()-]{8,22}$/.test(phone) || (dateOfBirth && (!/^\d{4}-\d{2}-\d{2}$/.test(dateOfBirth) || dateOfBirth > new Date().toISOString().slice(0,10))) || (gender && !['female','male','transgender','other'].includes(gender))) {
      return NextResponse.json({ error: 'Enter a valid name, phone number and profile details.' }, { status: 400 });
    }

    const { error: profileError } = await db.from('profiles').upsert({
      id: user.id, full_name: name, phone, updated_at: new Date().toISOString(),
    });
    if (profileError) throw profileError;

    const { error: optionalSchemaError } = await db.from('profiles').select('date_of_birth').eq('id', user.id).maybeSingle();
    const profileEnhancementsAvailable = !optionalSchemaError;
    if (optionalSchemaError && !['42703','PGRST204','PGRST205'].includes(optionalSchemaError.code || '')) throw optionalSchemaError;
    if (profileEnhancementsAvailable) {
      const { error } = await db.from('profiles').update({ date_of_birth: dateOfBirth, gender, interests: personalizationConsent ? interests : [], personalization_consent: personalizationConsent, updated_at: new Date().toISOString() }).eq('id', user.id);
      if (error) throw error;
    }

    const { data: customer, error: customerError } = await db.from('customers')
      .select('id').eq('auth_user_id', user.id).maybeSingle();
    if (customerError) throw customerError;

    if (!customer) {
      const { error } = await db.from('customers').insert({
        auth_user_id: user.id, full_name: name, email: user.email || '', phone,
      });
      if (error) throw error;
    } else {
      const { error } = await db.from('customers').update({
        full_name: name, email: user.email || '', phone, updated_at: new Date().toISOString(),
      }).eq('id', customer.id);
      if (error) throw error;
    }

    return NextResponse.json({ ok: true, profileEnhancementsAvailable });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Unable to save account.' }, { status: 400 });
  }
}
