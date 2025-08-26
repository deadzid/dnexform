import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';

export async function POST(req: NextRequest) {
  try {
    const { userId } = await req.json();
    if (!userId) return NextResponse.json({ success: false, error: 'Missing user id' }, { status: 400 });
    const { data, error } = await supabaseAdmin
      .schema('dnexforms')
      .from('forms_approval')
      .select('*')
      .eq('approver_id', userId)
      .order('approved_at', { ascending: false });
    if (error) throw new Error(error.message);
    return NextResponse.json({ success: true, data: data || [] });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message || 'Server error' }, { status: 500 });
  }
} 