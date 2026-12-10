import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const noStore = { 'Cache-Control': 'no-store, private, max-age=0' };
const allowedTopics = new Set([
  'General enquiry',
  'Product information',
  'Order status',
  'Shipping and delivery',
  'Returns and refunds',
  'Payment support',
  'Feedback',
]);

export async function POST(req: Request) {
  const origin = req.headers.get('origin');
  if (Number(req.headers.get('content-length') || 0) > 12000) return NextResponse.json({ error: 'Request is too large.' }, { status: 413, headers: noStore });
  if (!origin) {
    return NextResponse.json({ error: 'A same-origin request is required.' }, { status: 403, headers: noStore });
  }
  try {
    if (new URL(origin).host !== new URL(req.url).host) {
      return NextResponse.json({ error: 'Cross-origin request is not allowed.' }, { status: 403, headers: noStore });
    }
  } catch {
    return NextResponse.json({ error: 'Invalid request origin.' }, { status: 400, headers: noStore });
  }

  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400, headers: noStore });
  }

  // Honeypot: respond generically without storing likely automated submissions.
  if (typeof body?.website === 'string' && body.website.trim()) {
    return NextResponse.json({ ok: true }, { status: 201, headers: noStore });
  }

  const name = String(body?.name || '').trim();
  const email = String(body?.email || '').trim().toLowerCase();
  const phone = String(body?.phone || '').trim();
  const topic = String(body?.topic || '');
  const message = String(body?.message || '').trim();
  const privacyNoticeAcknowledged = body?.privacyNoticeAcknowledged === true;

  if (
    name.length < 2 || name.length > 100 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 ||
    phone.length > 30 ||
    !allowedTopics.has(topic) ||
    message.length < 10 || message.length > 3000 ||
    !privacyNoticeAcknowledged
  ) {
    return NextResponse.json({ error: 'Please check the form fields and acknowledge the Privacy Notice.' }, { status: 400, headers: noStore });
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!url || !secret) {
    return NextResponse.json({ error: 'Contact form storage is not configured yet. Please use the published contact email.' }, { status: 503, headers: noStore });
  }

  try {
    const db = createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } });
    const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
    const { count, error: countError } = await db
      .from('contact_inquiries')
      .select('id', { count: 'exact', head: true })
      .eq('email', email)
      .gte('created_at', since);

    if (countError) throw countError;
    if ((count || 0) >= 3) {
      return NextResponse.json({ error: 'Please wait before sending another enquiry from this email address.' }, { status: 429, headers: noStore });
    }

    const { error } = await db.from('contact_inquiries').insert({
      name,
      email,
      phone: phone || null,
      topic,
      message,
      privacy_notice_version: '2026-12-10',
      privacy_notice_acknowledged_at: new Date().toISOString(),
      status: 'new',
    });
    if (error) throw error;

    return NextResponse.json({ ok: true, message: 'Your enquiry has been received.' }, { status: 201, headers: noStore });
  } catch {
    return NextResponse.json({ error: 'We could not save your enquiry. Please use the published contact email while we restore the form.' }, { status: 503, headers: noStore });
  }
}
