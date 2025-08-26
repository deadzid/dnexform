import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';

/**
 * PATCH /api/admin/users/profile
 * Upserts a user profile (update if exists, insert if not) for the given user_id.
 * Accepts all profile fields. Returns debug info.
 */
export async function PATCH(req: NextRequest) {
  const debug: Record<string, any> = { timestamp: new Date().toISOString() };
  try {
    const body = await req.json();
    debug.request = body;
    const { user_id, ...fields } = body;
    if (!user_id) {
      return NextResponse.json({ success: false, message: 'user_id is required', debug }, { status: 400 });
    }
    // Check if profile exists
    const { data: existing, error: findError } = await supabaseAdmin
      .schema('dnexforms')
      .from('users_profiles')
      .select('*')
      .eq('user_id', user_id)
      .single();
    debug.existing = existing;
    debug.findError = findError;
    let result, error;
    if (existing) {
      // Update
      ({ data: result, error } = await supabaseAdmin
        .schema('dnexforms')
        .from('users_profiles')
        .update(fields)
        .eq('user_id', user_id)
        .select()
        .single());
      debug.action = 'update';
    } else {
      // Insert
      ({ data: result, error } = await supabaseAdmin
        .schema('dnexforms')
        .from('users_profiles')
        .insert([{ user_id, ...fields }])
        .select()
        .single());
      debug.action = 'insert';
    }
    debug.result = result;
    debug.error = error;
    if (error) {
      return NextResponse.json({ success: false, message: error.message, debug }, { status: 500 });
    }
    return NextResponse.json({ success: true, profile: result, debug }, { status: 200 });
  } catch (err) {
    debug.catch = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ success: false, message: 'Server error', debug }, { status: 500 });
  }
} 