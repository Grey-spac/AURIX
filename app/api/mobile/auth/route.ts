import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const privateHeaders = { 'Cache-Control': 'private, no-store, max-age=0' };
const reply = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: privateHeaders });

export async function POST(req: Request) {
  try {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    if (!url || !key) return reply({ error: 'Authentication service is not configured.' }, 503);

    const body = await req.json();
    const action = String(body.action || '');
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');
    const client = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

    if (action === 'login' || action === 'signup') {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 8 || password.length > 128) {
        return reply({ error: 'Enter a valid email and a password of at least 8 characters.' }, 400);
      }
      const result = action === 'login'
        ? await client.auth.signInWithPassword({ email, password })
        : await client.auth.signUp({ email, password });
      if (result.error) return reply({ error: result.error.message }, 400);
      const session = result.data.session;
      if (!session) return reply({ requiresEmailConfirmation: true, message: 'Check your email to confirm your account, then sign in.' }, 200);
      return reply({
        access_token: session.access_token,
        refresh_token: session.refresh_token,
        expires_at: session.expires_at,
        token_type: session.token_type,
        user: { id: result.data.user?.id, email: result.data.user?.email },
      });
    }

    if (action === 'refresh') {
      const refreshToken = String(body.refresh_token || '');
      if (refreshToken.length < 20 || refreshToken.length > 4096) return reply({ error: 'A valid refresh token is required.' }, 400);
      const { data, error } = await client.auth.refreshSession({ refresh_token: refreshToken });
      if (error || !data.session) return reply({ error: 'Your session has expired. Please sign in again.' }, 401);
      return reply({
        access_token: data.session.access_token,
        refresh_token: data.session.refresh_token,
        expires_at: data.session.expires_at,
        token_type: data.session.token_type,
        user: { id: data.user?.id, email: data.user?.email },
      });
    }

    return reply({ error: 'Unsupported authentication action.' }, 400);
  } catch {
    return reply({ error: 'Unable to complete authentication right now.' }, 500);
  }
}
