import { NextResponse } from 'next/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Server-side Meta Conversions API forwarding is intentionally paused.
 * The current storefront consent record is browser-local and cannot be
 * independently verified by this endpoint. Do not transmit purchase data
 * until consent evidence is persisted and checked server-side.
 */
export async function POST() {
  return NextResponse.json(
    { skipped: true, reason: 'Server-side conversion reporting is paused until server-verifiable advertising consent is implemented.' },
    { status: 410, headers: { 'Cache-Control': 'no-store' } },
  );
}
