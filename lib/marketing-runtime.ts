import { createClient } from '@supabase/supabase-js';

export type PublicMarketingRuntime = {
  googleTagManager?: string;
  ga4?: string;
  metaPixel?: string;
  googleAds?: string;
  metaCapiEnabled: boolean;
  events: { event_key: string; google_ads_enabled: boolean; meta_enabled: boolean; ga4_enabled: boolean; google_ads_conversion_label?: string | null }[];
  verificationTags: { name: string; content: string }[];
};

export async function getPublicMarketingRuntime(): Promise<PublicMarketingRuntime> {
  const empty: PublicMarketingRuntime = { metaCapiEnabled: false, events: [], verificationTags: [] };
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!url || !secret) return empty;
  try {
    const db = createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } });
    const [integrations, tags, eventSettings] = await Promise.all([
      db.from('marketing_integrations').select('provider,public_config,is_enabled'),
      db.from('marketing_verification_tags').select('meta_name,content,environment,is_enabled'),
      db.from('tracking_event_settings').select('event_key,google_ads_enabled,meta_enabled,ga4_enabled,google_ads_conversion_label'),
    ]);
    if (integrations.error || tags.error || eventSettings.error) return empty;
    const map = new Map((integrations.data || []).filter((x: any) => x.is_enabled).map((x: any) => [x.provider, x.public_config || {}]));
    const env = process.env.VERCEL_ENV || process.env.NODE_ENV || 'development';
    const allowed = (tags.data || []).filter((x: any) => x.is_enabled && (x.environment === 'all' || x.environment === env));
    const gtm = map.get('google_tag_manager') as any;
    const ga4 = map.get('ga4') as any;
    const meta = map.get('meta_pixel') as any;
    const ads = map.get('google_ads') as any;
    return {
      googleTagManager: gtm?.container_id && /^GTM-[A-Z0-9]+$/.test(gtm.container_id) && (!gtm.environment || gtm.environment === 'all' || gtm.environment === env) ? gtm.container_id : undefined,
      ga4: ga4?.measurement_id && /^G-[A-Z0-9]+$/.test(ga4.measurement_id) ? ga4.measurement_id : undefined,
      metaPixel: meta?.pixel_id && /^\d{5,25}$/.test(meta.pixel_id) ? meta.pixel_id : undefined,
      googleAds: ads?.conversion_id && /^AW-[0-9]+$/.test(ads.conversion_id) ? ads.conversion_id : undefined,
      // Server-side CAPI stays disabled until the site records and verifies ad consent server-side.
      metaCapiEnabled: false,
      events: eventSettings.data || [],
      verificationTags: allowed.filter((x: any) => /^[a-zA-Z0-9._:-]{1,100}$/.test(x.meta_name) && typeof x.content === 'string').map((x: any) => ({ name: x.meta_name, content: x.content })),
    };
  } catch {
    return empty;
  }
}
