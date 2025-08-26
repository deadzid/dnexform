import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';

/**
 * POST /api/auth/forgot-password
 * Handles password reset requests (placeholder, no email sending).
 */
export async function POST(req: NextRequest) {
  try {
    const { email } = await req.json();
    if (!email) {
      return NextResponse.json({ error: 'Email is required.' }, { status: 400 });
    }
    // Check if user exists
    const { data: user } = await supabaseAdmin
      .from('dnexforms.users')
      .select('id')
      .eq('email', email)
      .single();
    // Always return success for security
    return NextResponse.json({ success: true });
  } catch (err) {
    return NextResponse.json({ error: 'Server error.' }, { status: 500 });
  }
} 