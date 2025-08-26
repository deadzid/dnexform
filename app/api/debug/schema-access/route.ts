import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';

export async function GET() {
  try {
    // Query information_schema and pg_stat_user_tables for table statistics
    const sql = `
      SELECT
        t.table_name,
        t.table_type,
        s.n_live_tup AS row_count,
        s.last_vacuum,
        s.last_autovacuum,
        s.last_analyze,
        s.last_autoanalyze
      FROM information_schema.tables t
      LEFT JOIN pg_stat_user_tables s
        ON t.table_name = s.relname
      WHERE t.table_schema = 'dnexforms'
      ORDER BY t.table_name;
    `;
    const { data, error } = await supabaseAdmin.rpc('dnexforms.execute_sql', { query_text: sql });

    if (error) {
      console.error('Error querying information_schema:', error);
      return NextResponse.json({
        success: false,
        error,
        message: 'Failed to query information_schema for table statistics'
      }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      tables: data
    });
  } catch (error) {
    console.error('Test endpoint error:', error);
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
      stack: error instanceof Error ? error.stack : undefined
    }, { status: 500 });
  }
} 