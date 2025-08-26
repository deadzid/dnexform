import { createClient } from '@supabase/supabase-js';

/**
 * Supabase Admin client for server-side operations
 * Using service role key for admin access
 * @see https://supabase.com/docs/guides/getting-started/quickstarts/nextjs
 */

// Environment variables
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

// Detect if being imported in a client component
const isClient = typeof window !== 'undefined';

// This should NEVER happen - service key should only be used server-side
if (isClient) {
    console.error('==== CRITICAL DATABASE ERROR ====');
    console.error('Attempting to use supabaseAdmin client in a CLIENT component!');
    console.error('The service role key should NEVER be exposed to the client.');
    console.error('This is a security risk - use server actions or API routes instead.');
    console.error('====================================');
    throw new Error('Security violation: Attempting to use admin client in browser');
}

if (!supabaseUrl || !supabaseServiceKey) {
    console.error('==== CRITICAL DATABASE ERROR ====');
    console.error('Missing required environment variables for Supabase admin client:');
    console.error('- NEXT_PUBLIC_SUPABASE_URL:', supabaseUrl ? 'Set' : 'MISSING');
    console.error('- SUPABASE_SERVICE_ROLE_KEY:', supabaseServiceKey ? 'Set' : 'MISSING');
    console.error('Please check your .env.local file and ensure these values are set correctly');
    console.error('The application will not function correctly without these credentials');
    console.error('====================================');
}

// Create the admin client with service role (admin privileges)
export const supabaseAdmin = createClient(
    supabaseUrl || '',
    supabaseServiceKey || '', 
    {
        auth: {
            autoRefreshToken: false,
            persistSession: false
        }
    }
);

// Export for debugging
export const debugInfo = {
    url: supabaseUrl?.substring(0, 10) + '...',  // Show portion of URL for debugging
    hasUrl: Boolean(supabaseUrl),
    hasKey: Boolean(supabaseServiceKey),
    isClient: isClient
}; 