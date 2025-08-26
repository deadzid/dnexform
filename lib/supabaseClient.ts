import { createClient } from '@supabase/supabase-js';

/**
 * Supabase client for browser-side usage.
 * Using standard createClient instead of createBrowserClient to resolve connection issues.
 * @see https://supabase.com/docs/guides/getting-started/quickstarts/nextjs
 */
export const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true
    }
  }
); 