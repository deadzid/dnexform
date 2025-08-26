import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';

/**
 * GET /api/admin/users
 * Returns users, users_profiles, and users_sessions as separate arrays for debugging.
 */
export async function GET(req: NextRequest) {
  try {
    // Fetch all users
    const { data: users, error: usersError } = await supabaseAdmin
      .schema('dnexforms')
      .from('users')
      .select('*');
    if (usersError) throw usersError;

    // Fetch all profiles
    const { data: profiles, error: profilesError } = await supabaseAdmin
      .schema('dnexforms')
      .from('users_profiles')
      .select('*');
    if (profilesError) throw profilesError;

    // Fetch all sessions
    const { data: sessions, error: sessionsError } = await supabaseAdmin
      .schema('dnexforms')
      .from('users_sessions')
      .select('*');
    if (sessionsError) throw sessionsError;

    // Return all three tables separately
    return NextResponse.json({ success: true, users, profiles, sessions }, { status: 200 });
  } catch (err) {
    return NextResponse.json({ success: false, error: err instanceof Error ? err.message : String(err) }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const { table, operation, data } = await req.json();
    if (operation !== 'update' || table !== 'users' || !data?.id) {
      return NextResponse.json({ success: false, error: 'Invalid request' }, { status: 400 });
    }
    // Update user
    const { error } = await supabaseAdmin
      .schema('dnexforms')
      .from('users')
      .update(data)
      .eq('id', data.id);
    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }
    return NextResponse.json({ success: true }, { status: 200 });
  } catch (err) {
    return NextResponse.json({ success: false, error: err instanceof Error ? err.message : String(err) }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const { table, operation, data } = await req.json();
    if (operation === 'read' && table === 'users_profiles' && data?.user_id) {
      const { data: profiles, error } = await supabaseAdmin
        .schema('dnexforms')
        .from('users_profiles')
        .select('*')
        .eq('user_id', data.user_id);
      if (error) {
        return NextResponse.json({ success: false, error: error.message }, { status: 500 });
      }
      return NextResponse.json({ success: true, data: profiles }, { status: 200 });
    }
    return NextResponse.json({ success: false, error: 'Invalid request' }, { status: 400 });
  } catch (err) {
    return NextResponse.json({ success: false, error: err instanceof Error ? err.message : String(err) }, { status: 500 });
  }
} 