import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export const runtime = 'nodejs';

const resources = {
  coupons: { table: 'coupons', select: 'id,code,description,discount_type,discount_value,min_order_value,max_uses,used_count,max_discount,first_order_only,customer_id,applies_to,product_ids,category_ids,starts_at,expires_at,is_active,created_at', order: 'created_at' },
  pages: { table: 'custom_pages', select: 'id,title,slug,content,status,seo_title,seo_description,canonical_url,published_at,updated_at', order: 'updated_at' },
  redirects: { table: 'seo_redirects', select: 'id,source_path,destination_url,status_code,is_active,created_at', order: 'created_at' },
  campaigns: { table: 'marketing_campaigns', select: 'id,name,channel,utm_source,utm_medium,utm_campaign,starts_at,ends_at,status,metadata,created_at', order: 'created_at' },
  integrations: { table: 'marketing_integrations', select: 'id,provider,public_config,is_enabled,updated_at', order: 'provider' },
  templates: { table: 'notification_templates', select: 'id,channel,event_key,subject,body,is_active,updated_at', order: 'channel' },
  preferences: { table: 'admin_notification_preferences', select: 'id,admin_user_id,event_key,channel,is_enabled', order: 'event_key' },
} as const;
type Resource = keyof typeof resources;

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
function responseError(error: any) {
  const message = error?.message || 'Unable to manage this module.';
  return NextResponse.json({ error: message }, { status: /sign-in/i.test(message) ? 401 : /permission/i.test(message) ? 403 : 400 });
}
function getResource(value: string | null): Resource | null {
  return value && Object.prototype.hasOwnProperty.call(resources, value) ? value as Resource : null;
}
function clean(resource: Resource, body: any, userId: string): Record<string, any> {
  if (resource === 'coupons') return {
    code: String(body.code || '').trim().toUpperCase().slice(0, 40),
    description: String(body.description || '').trim().slice(0, 500) || null,
    discount_type: ['percentage','fixed'].includes(body.discount_type) ? body.discount_type : 'percentage',
    discount_value: Math.max(0, Number(body.discount_value) || 0),
    min_order_value: Math.max(0, Number(body.min_order_value) || 0),
    max_uses: body.max_uses === '' || body.max_uses == null ? null : Math.max(1, Math.floor(Number(body.max_uses))),
    max_discount: body.max_discount === '' || body.max_discount == null ? null : Math.max(0, Number(body.max_discount)),
    first_order_only: body.first_order_only === true,
    customer_id: body.customer_id || null,
    applies_to: ['all','products','categories'].includes(body.applies_to) ? body.applies_to : 'all',
    product_ids: Array.isArray(body.product_ids) ? body.product_ids : [],
    category_ids: Array.isArray(body.category_ids) ? body.category_ids : [],
    starts_at: body.starts_at || null, expires_at: body.expires_at || null,
    is_active: body.is_active === true,
  };
  if (resource === 'pages') return {
    title: String(body.title || '').trim().slice(0, 160),
    slug: String(body.slug || '').trim().toLowerCase().replace(/[^a-z0-9-]+/g,'-').replace(/^-|-$/g,'').slice(0,160),
    content: body.content && typeof body.content === 'object' ? body.content : { body: String(body.body || '') },
    status: ['draft','published','archived'].includes(body.status) ? body.status : 'draft',
    seo_title: String(body.seo_title || '').slice(0, 70) || null,
    seo_description: String(body.seo_description || '').slice(0, 170) || null,
    canonical_url: String(body.canonical_url || '').slice(0, 1000) || null,
    published_at: body.status === 'published' ? new Date().toISOString() : null,
    updated_at: new Date().toISOString(),
  };
  if (resource === 'redirects') return {
    source_path: String(body.source_path || '').trim().slice(0, 500),
    destination_url: String(body.destination_url || '').trim().slice(0, 1000),
    status_code: Number(body.status_code) === 302 ? 302 : 301,
    is_active: body.is_active !== false,
  };
  if (resource === 'campaigns') return {
    name: String(body.name || '').trim().slice(0, 160),
    channel: String(body.channel || 'website').slice(0, 60),
    utm_source: String(body.utm_source || '').slice(0, 120) || null,
    utm_medium: String(body.utm_medium || '').slice(0, 120) || null,
    utm_campaign: String(body.utm_campaign || '').slice(0, 160) || null,
    starts_at: body.starts_at || null, ends_at: body.ends_at || null,
    status: ['draft','scheduled','active','paused','completed'].includes(body.status) ? body.status : 'draft',
    metadata: body.metadata && typeof body.metadata === 'object' ? body.metadata : {},
  };
  if (resource === 'integrations') return {
    provider: String(body.provider || '').trim().slice(0, 80),
    public_config: body.public_config && typeof body.public_config === 'object' ? body.public_config : {},
    is_enabled: body.is_enabled === true, updated_at: new Date().toISOString(),
  };
  if (resource === 'templates') return {
    channel: ['email','sms','whatsapp','in_app'].includes(body.channel) ? body.channel : 'in_app',
    event_key: String(body.event_key || '').trim().slice(0, 100),
    subject: String(body.subject || '').slice(0, 200) || null,
    body: String(body.body || '').slice(0, 10000),
    is_active: body.is_active !== false, updated_at: new Date().toISOString(),
  };
  return {
    admin_user_id: userId,
    event_key: String(body.event_key || '').trim().slice(0, 100),
    channel: String(body.channel || 'in_app').slice(0, 30),
    is_enabled: body.is_enabled === true,
  };
}

export async function GET(req: Request) {
  try {
    const { user, db } = await context(req);
    const { searchParams } = new URL(req.url);
    const resource = getResource(searchParams.get('resource'));
    if (!resource) return NextResponse.json({ error: 'Unknown admin resource.' }, { status: 400 });
    const config = resources[resource];
    // Dynamic resource names/select lists cannot be represented as one Supabase generated union.
    const dynamicDb: any = db;
    let query: any = dynamicDb.from(config.table).select(config.select).order(config.order, { ascending: false }).limit(300);
    if (resource === 'preferences') query = query.eq('admin_user_id', user.id);
    const { data, error } = await query;
    if (error) throw error;
    return NextResponse.json({ items: data || [] }, { headers: { 'Cache-Control': 'private, no-store, max-age=0' } });
  } catch (error) { return responseError(error); }
}
export async function POST(req: Request) {
  try {
    const { user, db } = await context(req);
    const body = await req.json();
    const resource = getResource(body.resource);
    if (!resource) return NextResponse.json({ error: 'Unknown admin resource.' }, { status: 400 });
    const payload: Record<string, any> = clean(resource, body, user.id);
    if (resource === 'coupons' && (!payload.code || !Number.isFinite(payload.discount_value) || payload.discount_value <= 0)) return NextResponse.json({ error: 'Enter a coupon code and a positive discount value.' }, { status: 400 });
    if (resource === 'pages' && (!payload.title || !payload.slug)) return NextResponse.json({ error: 'Page title and slug are required.' }, { status: 400 });
    if (resource === 'redirects' && (typeof payload.source_path !== 'string' || !payload.source_path.startsWith('/') || !payload.destination_url)) return NextResponse.json({ error: 'Use a source path beginning with / and provide a destination.' }, { status: 400 });
    if (resource === 'campaigns' && !payload.name) return NextResponse.json({ error: 'Campaign name is required.' }, { status: 400 });
    if (resource === 'templates' && (!payload.event_key || !payload.body)) return NextResponse.json({ error: 'Template event and message are required.' }, { status: 400 });
    const { data, error } = await db.from(resources[resource].table).insert(payload).select('*').single();
    if (error) throw error;
    await db.from('admin_activity_log').insert({ admin_user_id: user.id, action: resource + '_created', entity_type: resource, entity_id: data.id, details: { label: data.code || data.title || data.name || data.provider || data.event_key || data.source_path } });
    return NextResponse.json({ item: data }, { status: 201 });
  } catch (error) { return responseError(error); }
}
export async function PATCH(req: Request) {
  try {
    const { user, db } = await context(req);
    const body = await req.json();
    const resource = getResource(body.resource);
    const id = String(body.id || '');
    if (!resource || !/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.json({ error: 'Choose a valid record.' }, { status: 400 });
    const payload = clean(resource, body, user.id);
    delete (payload as any).admin_user_id;
    if (resource === 'preferences') {
      const { data, error } = await db.from(resources[resource].table).upsert({ ...payload, admin_user_id: user.id }, { onConflict: 'admin_user_id,event_key,channel' }).select('*').single();
      if (error) throw error;
      return NextResponse.json({ item: data });
    }
    const { data, error } = await db.from(resources[resource].table).update(payload).eq('id', id).select('*').single();
    if (error) throw error;
    await db.from('admin_activity_log').insert({ admin_user_id: user.id, action: resource + '_updated', entity_type: resource, entity_id: id, details: {} });
    return NextResponse.json({ item: data });
  } catch (error) { return responseError(error); }
}
export async function DELETE(req: Request) {
  try {
    const { user, db } = await context(req);
    const { searchParams } = new URL(req.url);
    const resource = getResource(searchParams.get('resource'));
    const id = searchParams.get('id') || '';
    if (!resource || !/^[0-9a-f-]{36}$/i.test(id) || resource === 'preferences') return NextResponse.json({ error: 'Choose a valid record.' }, { status: 400 });
    const { error } = await db.from(resources[resource].table).delete().eq('id', id);
    if (error) throw error;
    await db.from('admin_activity_log').insert({ admin_user_id: user.id, action: resource + '_deleted', entity_type: resource, entity_id: id, details: {} });
    return NextResponse.json({ ok: true });
  } catch (error) { return responseError(error); }
}
