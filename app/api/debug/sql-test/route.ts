import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';

export async function GET() {
  try {
    // Test 1: Simple schema check
    console.log('Test 1: Checking schema existence...');
    const schemaQuery = `
      SELECT schema_name 
      FROM information_schema.schemata 
      WHERE schema_name = 'dnexforms';
    `;
    
    const { data: schemaTest, error: schemaError } = await supabaseAdmin
      .rpc('execute_sql', { query_text: schemaQuery });

    if (schemaError) {
      console.error('Schema test error:', schemaError);
      return NextResponse.json({
        success: false,
        error: schemaError,
        test: 'schema check',
        query: schemaQuery
      }, { status: 500 });
    }

    // Test 2: Check table stats directly
    console.log('Test 2: Getting table stats directly...');
    const statsQuery = `
      SELECT 
        schemaname,
        relname as table_name,
        n_live_tup as row_count,
        pg_size_pretty(pg_total_relation_size(quote_ident(schemaname) || '.' || quote_ident(relname))) as total_size,
        last_vacuum,
        last_autovacuum
      FROM pg_stat_user_tables
      WHERE schemaname = 'dnexforms'
      LIMIT 1;
    `;

    const { data: statsTest, error: statsError } = await supabaseAdmin
      .rpc('execute_sql', { query_text: statsQuery });

    if (statsError) {
      console.error('Stats test error:', statsError);
      return NextResponse.json({
        success: false,
        error: statsError,
        test: 'table stats',
        query: statsQuery
      }, { status: 500 });
    }

    // Test 3: Check function existence
    console.log('Test 3: Checking function existence...');
    const functionQuery = `
      SELECT routine_name, routine_schema
      FROM information_schema.routines
      WHERE routine_name = 'get_table_stats'
      AND routine_schema = 'dnexforms';
    `;

    const { data: functionTest, error: functionError } = await supabaseAdmin
      .rpc('execute_sql', { query_text: functionQuery });

    if (functionError) {
      console.error('Function test error:', functionError);
      return NextResponse.json({
        success: false,
        error: functionError,
        test: 'function check',
        query: functionQuery
      }, { status: 500 });
    }

    // All tests passed
    return NextResponse.json({
      success: true,
      results: {
        schemaTest,
        statsTest,
        functionTest
      }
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