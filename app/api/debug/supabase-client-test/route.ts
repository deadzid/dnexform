import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { v4 as uuidv4 } from 'uuid';

export async function GET(request: NextRequest) {
  const debug: any = {};
  debug.env = {
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY?.slice(0, 8) + '...'
  };

  // Test select
  try {
    const { data, error } = await supabaseAdmin
      .from('dnexforms.forms')
      .select('*')
      .limit(1);
    debug.select = { data, error };
  } catch (err) {
    debug.select = { error: err instanceof Error ? err.message : String(err) };
  }

  // Test insert
  try {
    const testId = uuidv4();
    const { data, error } = await supabaseAdmin
      .from('dnexforms.forms')
      .insert({ id: testId, title: 'Debug Insert', category: 'admin', created_at: new Date().toISOString(), updated_at: new Date().toISOString() })
      .select()
      .single();
    debug.insert = { data, error };
  } catch (err) {
    debug.insert = { error: err instanceof Error ? err.message : String(err) };
  }

  return NextResponse.json({ debug });
} 