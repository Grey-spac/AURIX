import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const noStore = { "Cache-Control": "no-store, private, max-age=0" };

export async function POST(req: Request) {
  const origin = req.headers.get("origin");
  if (!origin) return NextResponse.json({ error: "A same-origin request is required." }, { status: 403, headers: noStore });
  if (Number(req.headers.get("content-length") || 0) > 8192) return NextResponse.json({ error: "Request is too large." }, { status: 413, headers: noStore });
  if (origin) {
    try {
      if (new URL(origin).host !== new URL(req.url).host) {
        return NextResponse.json({ error: "Cross-origin request is not allowed." }, { status: 403, headers: noStore });
      }
    } catch {
      return NextResponse.json({ error: "Invalid request origin." }, { status: 400, headers: noStore });
    }
  }

  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400, headers: noStore });
  }

  const visitorId = String(body?.visitorId || "");
  const analytics = body?.analytics;
  const advertising = body?.advertising;
  const policyVersion = Number(body?.policyVersion);
  const action = String(body?.action || "");

  if (
    !/^[a-zA-Z0-9_-]{16,80}$/.test(visitorId) ||
    typeof analytics !== "boolean" ||
    typeof advertising !== "boolean" ||
    policyVersion !== 3 ||
    !["accepted_all", "rejected_optional", "customized"].includes(action)
  ) {
    return NextResponse.json({ error: "Invalid privacy preference." }, { status: 400, headers: noStore });
  }
  if (action === "accepted_all" && (!analytics || !advertising)) {
    return NextResponse.json({ error: "The selected action does not match the saved preferences." }, { status: 400, headers: noStore });
  }
  if (action === "rejected_optional" && (analytics || advertising)) {
    return NextResponse.json({ error: "The selected action does not match the saved preferences." }, { status: 400, headers: noStore });
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!url || !secret) {
    return NextResponse.json({ error: "Privacy receipt storage is not configured." }, { status: 503, headers: noStore });
  }

  try {
    const db = createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data, error } = await db
      .from("privacy_consent_records")
      .insert({
        visitor_id: visitorId,
        policy_version: policyVersion,
        analytics_enabled: analytics,
        advertising_enabled: advertising,
        action,
        consent_source: "website_cookie_preferences",
      })
      .select("id,created_at")
      .single();

    if (error || !data) {
      return NextResponse.json({ error: "Privacy receipt storage is not available. Your browser preference remains saved." }, { status: 503, headers: noStore });
    }
    return NextResponse.json({ ok: true, receipt_id: data.id, recorded_at: data.created_at }, { headers: noStore });
  } catch {
    return NextResponse.json({ error: "Unable to record this privacy choice." }, { status: 503, headers: noStore });
  }
}
