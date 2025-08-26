import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';

// GET: Return all webhook configs from the DB only
export async function GET() {
  try {
    const { data, error } = await supabaseAdmin
      .schema('dnexforms')
      .from('webhook_configs')
      .select('*');
    if (error) throw error;
    return NextResponse.json({ success: true, configs: data });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// POST: Upsert configs (array of configs)
export async function POST(req: NextRequest) {
  try {
    const { configs } = await req.json();
    if (!Array.isArray(configs)) {
      return NextResponse.json({ success: false, error: 'Invalid configs format', configs }, { status: 400 });
    }
    // Convert empty string to null for jsonb columns
    const cleanConfigs = configs.map(cfg => ({
      ...cfg,
      payload_template: cfg.payload_template || null,
      headers: cfg.headers || null,
    }));
    const { data, error } = await supabaseAdmin
      .schema('dnexforms')
      .from('webhook_configs')
      .upsert(cleanConfigs, { onConflict: 'trigger_type' })
      .select();
    if (error) {
      console.error('Supabase upsert error:', error, 'Payload:', cleanConfigs);
      return NextResponse.json({ success: false, error: error.message, supabaseError: error, configs: cleanConfigs }, { status: 500 });
    }
    if (!data) {
      return NextResponse.json({ success: false, error: 'No data returned from upsert', configs: cleanConfigs }, { status: 500 });
    }
    return NextResponse.json({ success: true, configs: data });
  } catch (error: any) {
    console.error('API error:', error);
    return NextResponse.json({ success: false, error: error.message, errorObj: error }, { status: 500 });
  }
} 