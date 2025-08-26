import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';

/**
 * API endpoint to get current session information (no mock data)
 */
export async function GET(request: NextRequest) {
  try {
    // Get session token from cookie
    const cookie = request.headers.get('cookie') || '';
    const match = cookie.match(/session_token=([^;]+)/);
    const token = match ? match[1] : null;

    if (!token) {
      return NextResponse.json({ success: false, error: 'No session token found', user: null });
    }

    // Look up session in dnexforms.users_sessions
    const { data: session, error: sessionError } = await supabaseAdmin
      .schema('dnexforms')
      .from('users_sessions')
      .select('user_id, expires_at, created_at')
      .eq('token', token)
      .single();

    if (sessionError || !session) {
      return NextResponse.json({ success: false, error: 'Session not found', user: null });
    }

    // Check if session is expired
    if (new Date(session.expires_at) < new Date()) {
      return NextResponse.json({ success: false, error: 'Session expired', user: null });
    }

    // Idle timeout: extend expires_at by 30 minutes, but not past 1 day from created_at
    const now = new Date();
    const idleTimeoutMs = 30 * 60 * 1000; // 30 minutes
    const absoluteExpiry = new Date(session.created_at);
    absoluteExpiry.setDate(absoluteExpiry.getDate() + 1); // 1 day absolute expiry
    let newExpiresAt = new Date(now.getTime() + idleTimeoutMs);
    if (newExpiresAt > absoluteExpiry) newExpiresAt = absoluteExpiry;
    // Only update if session is still valid and not already at max
    if (new Date(session.expires_at) < newExpiresAt) {
      await supabaseAdmin
        .schema('dnexforms')
        .from('users_sessions')
        .update({ expires_at: newExpiresAt.toISOString() })
        .eq('token', token);
    }

    // Look up user in dnexforms.users
    const { data: user, error: userError } = await supabaseAdmin
      .schema('dnexforms')
      .from('users')
      .select('id, email, role, created_at, updated_at')
      .eq('id', session.user_id)
      .single();

    if (userError || !user) {
      return NextResponse.json({ success: false, error: 'User not found', user: null });
    }

    return NextResponse.json({ success: true, user });
  } catch (err) {
    return NextResponse.json({ success: false, error: err instanceof Error ? err.message : String(err), user: null });
  }
} 