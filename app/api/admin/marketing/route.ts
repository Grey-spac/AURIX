import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const providers = ['google_tag_manager','google_ads','ga4','meta_pixel','meta_capi'] as const;
const events = ['purchase','add_to_cart','begin_checkout','add_payment_info','sign_up','login','generate_lead','contact','search','view_item','view_item_list'] as const;
type Provider = typeof providers[number];

async function context(req: Request) {
  const token = req.headers.get('authorization')?.replace(/^Bearer\s+/i, '');
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const pub = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!token || !url || !pub || !secret) throw new Error('Administrator sign-in required.');
  const auth = createClient(url, pub, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await auth.auth.getUser(token);
  if (error || !data.user || data.user.app_metadata?.role !== 'admin') throw new Error('Administrator permission required.');
  return { user: data.user, db: createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } }) };
}
function fail(error: any) {
  const message = error?.message || 'Unable to manage marketing integrations.';
  return NextResponse.json({ error: message }, { status: /sign-in/i.test(message) ? 401 : /permission/i.test(message) ? 403 : 400, headers: { 'Cache-Control': 'private, no-store' } });
}
function safeConfig(provider: Provider, raw: any) {
  const c = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const text = (key: string, max = 300) => String(c[key] ?? '').trim().slice(0, max);
  if (provider === 'google_tag_manager') {
    const id = text('container_id', 24).toUpperCase();
    if (id && !/^GTM-[A-Z0-9]+$/.test(id)) throw new Error('GTM Container ID must look like GTM-XXXXXXX.');
    return { container_id: id, environment: ['all','production','preview'].includes(text('environment')) ? text('environment') : 'all' };
  }
  if (provider === 'ga4') {
    const id = text('measurement_id', 20).toUpperCase();
    if (id && !/^G-[A-Z0-9]+$/.test(id)) throw new Error('GA4 Measurement ID must look like G-XXXXXXXXXX.');
    return { measurement_id: id, send_page_view: false };
  }
  if (provider === 'google_ads') {
    const id = text('conversion_id', 30).toUpperCase();
    if (id && !/^AW-[0-9]+$/.test(id)) throw new Error('Google Ads Conversion ID must look like AW-123456789.');
    return { conversion_id: id, default_currency: 'INR' };
  }
  if (provider === 'meta_pixel' || provider === 'meta_capi') {
    const id = text('pixel_id', 30);
    if (id && !/^\d{5,25}$/.test(id)) throw new Error('Meta Pixel ID must contain 5–25 digits.');
    return { pixel_id: id };
  }
  return {};
}

export async function GET(req: Request) {
  try {
    const { db } = await context(req);
    const [integrations, secrets, eventSettings, tags] = await Promise.all([
      db.from('marketing_integrations').select('id,provider,public_config,is_enabled,updated_at').order('provider'),
      db.from('marketing_integration_secrets').select('integration_id'),
      db.from('tracking_event_settings').select('*').order('event_key'),
      db.from('marketing_verification_tags').select('*').order('provider'),
    ]);
    for (const result of [integrations,secrets,eventSettings,tags]) if (result.error) throw result.error;
    const secretIds = new Set((secrets.data || []).map((s: any) => s.integration_id));
    return NextResponse.json({
      integrations: (integrations.data || []).map((item: any) => item.provider === 'meta_capi'
        ? { ...item, is_enabled: false }
        : { ...item, has_access_token: secretIds.has(item.id) }),
      events: eventSettings.data || [], verification_tags: tags.data || [],
    }, { headers: { 'Cache-Control': 'private, no-store, max-age=0' } });
  } catch (error) { return fail(error); }
}

export async function PATCH(req: Request) {
  try {
    const { user, db } = await context(req);
    const body = await req.json();
    if (Array.isArray(body.integrations)) {
      for (const item of body.integrations) {
        if (!providers.includes(item.provider)) throw new Error('Unsupported marketing provider.');
        const provider = item.provider as Provider;
        const public_config = safeConfig(provider, item.public_config);
        const is_enabled = item.is_enabled === true;
        if (provider === 'meta_capi' && is_enabled) throw new Error('Meta server-side conversions are paused until server-verifiable advertising consent is implemented.');
        const requiredId = provider === 'google_tag_manager' ? (public_config as any).container_id
          : provider === 'ga4' ? (public_config as any).measurement_id
          : provider === 'google_ads' ? (public_config as any).conversion_id
          : (public_config as any).pixel_id;
        if (is_enabled && !requiredId) throw new Error('Add a valid tracking ID before enabling this integration.');
        const existing = await db.from('marketing_integrations').select('id').eq('provider', provider).maybeSingle();
        if (existing.error) throw existing.error;
        let integrationId = existing.data?.id;
        if (integrationId) {
          const updated = await db.from('marketing_integrations').update({ public_config, is_enabled, updated_at: new Date().toISOString() }).eq('id', integrationId).select('id').single();
          if (updated.error) throw updated.error;
        } else {
          const inserted = await db.from('marketing_integrations').insert({ provider, public_config, is_enabled }).select('id').single();
          if (inserted.error) throw inserted.error;
          integrationId = inserted.data.id;
        }
        if (provider === 'meta_capi') {
          const removedSecret = await db.from('marketing_integration_secrets').delete().eq('integration_id', integrationId);
          if (removedSecret.error) throw removedSecret.error;
        }
        await db.from('admin_activity_log').insert({ admin_user_id: user.id, action: 'marketing_integration_saved', entity_type: 'marketing_integration', entity_id: integrationId, details: { provider, enabled: is_enabled } });
      }
    }
    if (Array.isArray(body.events)) {
      for (const event of body.events) {
        if (!events.includes(event.event_key)) throw new Error('Unsupported tracking event.');
        const value = event.conversion_value == null || event.conversion_value === '' ? null : Number(event.conversion_value);
        if (value !== null && (!Number.isFinite(value) || value < 0 || value > 100000000)) throw new Error('Conversion value must be a valid non-negative amount.');
        const { error } = await db.from('tracking_event_settings').upsert({
          event_key: event.event_key, google_ads_enabled: event.google_ads_enabled === true,
          meta_enabled: event.meta_enabled === true, ga4_enabled: event.ga4_enabled !== false,
          google_ads_conversion_label: String(event.google_ads_conversion_label || '').slice(0, 200) || null,
          conversion_value: value, currency_code: /^[A-Z]{3}$/.test(String(event.currency_code || 'INR')) ? String(event.currency_code || 'INR') : 'INR',
          updated_at: new Date().toISOString(),
        }, { onConflict: 'event_key' });
        if (error) throw error;
      }
      await db.from('admin_activity_log').insert({ admin_user_id: user.id, action: 'tracking_event_settings_saved', entity_type: 'tracking_event_settings', details: { count: body.events.length } });
    }
    if (Array.isArray(body.verification_tags)) {
      for (const tag of body.verification_tags) {
        const provider = String(tag.provider || '');
        const meta_name = String(tag.meta_name || '').trim();
        const content = String(tag.content || '').trim();
        const environment = ['all','production','preview'].includes(tag.environment) ? tag.environment : 'production';
        if (!['google','bing','pinterest','facebook','other'].includes(provider)) throw new Error('Unsupported verification provider.');
        if (!/^[a-zA-Z0-9._:-]{1,100}$/.test(meta_name) || !content || content.length > 500) throw new Error('Enter a valid meta tag name and verification content.');
        const { error } = await db.from('marketing_verification_tags').upsert({
          provider, meta_name, content, environment, is_enabled: tag.is_enabled !== false, updated_at: new Date().toISOString(),
        }, { onConflict: 'provider,meta_name,environment' });
        if (error) throw error;
      }
      await db.from('admin_activity_log').insert({ admin_user_id: user.id, action: 'verification_tags_saved', entity_type: 'marketing_verification_tags', details: { count: body.verification_tags.length } });
    }
    return NextResponse.json({ ok: true }, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (error) { return fail(error); }
}
