import { createClient } from '@supabase/supabase-js';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

/** Browser-safe Supabase client. Never place the secret/service-role key here. */
export const supabase = url && publishableKey ? createClient(url, publishableKey) : null;
