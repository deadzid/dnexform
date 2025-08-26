import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';

/**
 * GET /api/debug/db-test
 * Test endpoint to check dnexforms schema and tables
 */
export async function GET() {
  const results: Record<string, any> = {};
  
  try {
    // Test direct schema access
    const schemaQuery = `
      SELECT schema_name 
      FROM information_schema.schemata 
      WHERE schema_name = 'dnexforms'
    `;
    
    try {
      // Try direct database query using admin client
      const { data: schemaData, error: schemaError } = await supabaseAdmin.rpc('exec_query', {
        query_text: schemaQuery
      });
      
      results.schema_check = {
        success: !schemaError,
        data: schemaData,
        error: schemaError
      };
    } catch (error) {
      results.schema_check = {
        success: false,
        error: error instanceof Error ? error.message : String(error)
      };
    }

    // Test tables in dnexforms schema
    const tablesQuery = `
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'dnexforms'
    `;
    
    try {
      // Try direct database query
      const { data: tablesData, error: tablesError } = await supabaseAdmin.rpc('exec_query', {
        query_text: tablesQuery
      });
      
      results.tables_check = {
        success: !tablesError,
        data: tablesData,
        error: tablesError
      };
    } catch (error) {
      results.tables_check = {
        success: false,
        error: error instanceof Error ? error.message : String(error)
      };
    }

    // Test functions in dnexforms schema
    const functionsQuery = `
      SELECT proname, pronamespace::regnamespace as schema, pronargs 
      FROM pg_proc 
      WHERE proname IN ('exec_query', 'execute_sql', 'query_wrapper')
    `;
    
    try {
      // Try direct database query
      const { data: functionsData, error: functionsError } = await supabaseAdmin.rpc('exec_query', {
        query_text: functionsQuery
      });
      
      results.functions_check = {
        success: !functionsError,
        data: functionsData,
        error: functionsError
      };
    } catch (error) {
      results.functions_check = {
        success: false,
        error: error instanceof Error ? error.message : String(error)
      };
    }

    // Test access to dnexforms.forms table directly
    try {
      const { data: formsData, error: formsError } = await supabaseAdmin
        .from('dnexforms.forms')
        .select('*')
        .limit(1);
      
      results.forms_access = {
        success: !formsError,
        data: formsData ? formsData.length : 0,
        error: formsError
      };
    } catch (error) {
      results.forms_access = {
        success: false,
        error: error instanceof Error ? error.message : String(error)
      };
    }

    return NextResponse.json({
      success: true,
      results,
      message: 'Database diagnostic tests completed'
    });
  } catch (error) {
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : String(error),
      message: 'Database diagnostic test failed'
    }, { status: 500 });
  }
} 