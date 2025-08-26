import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';

/**
 * POST /api/debug/session-info
 * Returns session and user info for a given session token (for debugging only).
 */
export async function POST(req: NextRequest) {
  const debug: Record<string, any> = {};
  
  try {
    const { token } = await req.json();
    debug.token = token;
    
    if (!token) {
      return NextResponse.json({ error: 'No token provided.', debug }, { status: 400 });
    }
    
    console.log('Debug endpoint checking token:', token);
    
    // Try both possible table names for sessions
    const sessionRes = await supabaseAdmin
      .from('dnexforms_sessions')
      .select('*')
      .eq('token', token)
      .single();
      
    debug.sessionRes = sessionRes;
    const session = sessionRes.data || null;
    
    // Session validity check
    let sessionStatus = 'valid';
    if (!session) {
      sessionStatus = 'not_found';
    } else if (new Date(session.expires_at) < new Date()) {
      sessionStatus = 'expired';
    }
    
    debug.sessionStatus = sessionStatus;
    
    let user = null;
    if (session && session.user_id) {
      // Get user details
      const userRes = await supabaseAdmin
        .from('dnexforms_users')
        .select('id, email, role, created_at, updated_at')
        .eq('id', session.user_id)
        .single();
        
      debug.userRes = userRes;
      user = userRes.data || null;
    }
    
    // Check for schema or table issues
    const sessionTableExists = await checkTableExists('dnexforms_sessions');
    const userTableExists = await checkTableExists('dnexforms_users');
    
    debug.dbChecks = {
      sessionTableExists,
      userTableExists
    };
    
    // Extra diagnostics
    debug.rawCookieValue = token;
    debug.tokenLength = token.length;
    
    return NextResponse.json({
      session,
      user,
      sessionStatus,
      debug: {
        token,
        sessionExists: !!session,
        userExists: !!user,
        sessionExpiry: session ? session.expires_at : null,
        isExpired: session ? new Date(session.expires_at) < new Date() : null,
        ...debug
      }
    });
  } catch (err) {
    console.error('Session info debug error:', err);
    return NextResponse.json({ 
      error: 'Server error', 
      errorMessage: err instanceof Error ? err.message : String(err),
      debug
    }, { status: 500 });
  }
}

/**
 * Helper function to check if a table exists
 */
async function checkTableExists(tableName: string): Promise<boolean> {
  try {
    const { count } = await supabaseAdmin
      .from(tableName)
      .select('*', { count: 'exact', head: true });
    
    return count !== null;
  } catch (err) {
    console.error(`Error checking table ${tableName}:`, err);
    return false;
  }
} 