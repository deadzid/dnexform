import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const table = searchParams.get('table');
  if (!table) {
    return NextResponse.json({ success: false, error: 'Missing table parameter' }, { status: 400 });
  }
  // Only allow alphanumeric and underscores for table name
  if (!/^[a-zA-Z0-9_]+$/.test(table)) {
    return NextResponse.json({ success: false, error: 'Invalid table name' }, { status: 400 });
  }
  try {
    const { data, error } = await supabaseAdmin.rpc('exec_sql', {
      sql: `
        SELECT column_name, data_type
        FROM information_schema.columns
        WHERE table_schema = 'dnexforms' AND table_name = '${table}'
        ORDER BY ordinal_position
      `
    });
    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }
    return NextResponse.json({ success: true, columns: data });
  } catch (err) {
    return NextResponse.json({ success: false, error: err instanceof Error ? err.message : String(err) }, { status: 500 });
  }
} 