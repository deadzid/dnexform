import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';

const SETTINGS_KEY = 'telegram';

export async function GET() {
  const { data, error } = await supabaseAdmin
    .schema('dnexforms')
    .from('admin_settings')
    .select('value')
    .eq('key', SETTINGS_KEY)
    .single();
  if (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
  return NextResponse.json({ success: true, value: data?.value || null });
}

export async function POST(req: NextRequest) {
  try {
    const value = await req.json();
    const { error } = await supabaseAdmin
      .schema('dnexforms')
      .from('admin_settings')
      .upsert({ key: SETTINGS_KEY, value, updated_at: new Date().toISOString() }, { onConflict: 'key' });
    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }
    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
} 