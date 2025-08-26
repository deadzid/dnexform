import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';

export async function GET() {
  try {
    // Test 1: Try to access information_schema directly
    console.log('Test 1: Accessing information_schema...');
    const { data: schemaTest, error: schemaError } = await supabaseAdmin
      .from('information_schema.tables')
      .select('*')
      .limit(1);

    if (schemaError) {
      console.error('Schema test error:', schemaError);
      return NextResponse.json({
        success: false,
        error: schemaError,
        test: 'information_schema access'
      }, { status: 500 });
    }

    // Test 2: Try to access a specific table in dnexforms schema
    console.log('Test 2: Accessing dnexforms schema...');
    const { data: dnexTest, error: dnexError } = await supabaseAdmin
      .from('dnexforms.users')
      .select('*')
      .limit(1);

    if (dnexError) {
      console.error('Dnexforms test error:', dnexError);
      return NextResponse.json({
        success: false,
        error: dnexError,
        test: 'dnexforms schema access'
      }, { status: 500 });
    }

    // Test 3: Try to execute the get_table_stats function directly
    console.log('Test 3: Testing get_table_stats function...');
    const { data: statsTest, error: statsError } = await supabaseAdmin
      .rpc('get_table_stats', {
        schema_name: 'dnexforms',
        table_name: 'users'
      });

    if (statsError) {
      console.error('Stats function test error:', statsError);
      return NextResponse.json({
        success: false,
        error: statsError,
        test: 'get_table_stats function'
      }, { status: 500 });
    }

    // All tests passed
    return NextResponse.json({
      success: true,
      results: {
        schemaTest,
        dnexTest,
        statsTest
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