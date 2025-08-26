import { NextResponse } from 'next/server';
import { executeDirectQuery } from '@/lib/database';
import { supabase } from '@/lib/supabaseClient';
import { supabaseAdmin } from '@/lib/supabaseAdmin';

/**
 * Debug API route to test connection to dnexforms schema and forms table
 * Returns detailed diagnostics about database connection and schema access
 */
export async function GET() {
  console.log('Starting database diagnostic tests...');
  
  const diagnostics: any = {
    timestamp: new Date().toISOString(),
    supabase_connection: { success: false, details: null, error: null },
    supabase_admin_connection: { success: false, details: null, error: null },
    schema_exists: { success: false, details: null, error: null },
    forms_table_exists: { success: false, details: null, error: null },
    forms_data_sample: { success: false, count: 0, data: null, error: null },
    schema_info: { tables: [], error: null },
    query_methods: { direct_query: false, supabase_client: false, supabase_admin: false, rpc: false }
  };

  try {
    // Test 1: Basic Supabase connection (browser client)
    console.log('Testing basic Supabase browser client connection...');
    try {
      const { data: connData, error: connError } = await supabase
        .from('dnexforms.forms')
        .select('count(*)', { count: 'exact', head: true });
      
      diagnostics.supabase_connection = {
        success: !connError,
        details: connData,
        error: connError ? connError.message : null
      };
      
      if (!connError) {
        diagnostics.query_methods.supabase_client = true;
      }
    } catch (connErr) {
      diagnostics.supabase_connection.error = 
        connErr instanceof Error ? connErr.message : String(connErr);
    }

    // Test 1B: Basic SupabaseAdmin connection
    console.log('Testing supabaseAdmin connection...');
    try {
      const { data: adminConnData, error: adminConnError } = await supabaseAdmin
        .from('dnexforms.forms')
        .select('count(*)', { count: 'exact', head: true });
      
      diagnostics.supabase_admin_connection = {
        success: !adminConnError,
        details: adminConnData,
        error: adminConnError ? adminConnError.message : null
      };
      
      if (!adminConnError) {
        diagnostics.query_methods.supabase_admin = true;
      }
    } catch (adminConnErr) {
      diagnostics.supabase_admin_connection.error = 
        adminConnErr instanceof Error ? adminConnErr.message : String(adminConnErr);
    }

    // Test 2: Check if schema exists
    console.log('Checking if dnexforms schema exists...');
    const schemaQuery = `
      SELECT EXISTS (
        SELECT FROM information_schema.schemata 
        WHERE schema_name = 'dnexforms'
      ) as schema_exists;
    `;
    
    try {
      const schemaResult = await executeDirectQuery(schemaQuery);
      diagnostics.schema_exists = {
        success: !schemaResult.error && schemaResult.data?.[0]?.schema_exists === true,
        details: schemaResult.data,
        error: schemaResult.error ? JSON.stringify(schemaResult.error) : null
      };
      
      if (!schemaResult.error) {
        diagnostics.query_methods.direct_query = true;
      }
    } catch (schemaErr) {
      diagnostics.schema_exists.error = 
        schemaErr instanceof Error ? schemaErr.message : String(schemaErr);
    }

    // Test 3: Check if forms table exists
    console.log('Checking if forms table exists in dnexforms schema...');
    const tableQuery = `
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'dnexforms' AND table_name = 'forms'
      ) as table_exists;
    `;
    
    try {
      const tableResult = await executeDirectQuery(tableQuery);
      diagnostics.forms_table_exists = {
        success: !tableResult.error && tableResult.data?.[0]?.table_exists === true,
        details: tableResult.data,
        error: tableResult.error ? JSON.stringify(tableResult.error) : null
      };
    } catch (tableErr) {
      diagnostics.forms_table_exists.error = 
        tableErr instanceof Error ? tableErr.message : String(tableErr);
    }

    // Test 4: Get forms data sample
    console.log('Attempting to retrieve sample data from forms table...');
    const formsQuery = `
      SELECT id, title, category, description, created_at 
      FROM dnexforms.forms 
      ORDER BY created_at DESC 
      LIMIT 5;
    `;
    
    try {
      const formsResult = await executeDirectQuery(formsQuery);
      
      // Also try the count query to see how many forms exist
      const countQuery = `SELECT COUNT(*) as form_count FROM dnexforms.forms;`;
      const countResult = await executeDirectQuery(countQuery);
      
      diagnostics.forms_data_sample = {
        success: !formsResult.error && Array.isArray(formsResult.data),
        count: countResult.data?.[0]?.form_count || 0,
        data: formsResult.data,
        error: formsResult.error ? JSON.stringify(formsResult.error) : null
      };
    } catch (formsErr) {
      diagnostics.forms_data_sample.error = 
        formsErr instanceof Error ? formsErr.message : String(formsErr);
    }

    // Test 5: Get schema tables information
    console.log('Getting dnexforms schema structure...');
    const schemaInfoQuery = `
      SELECT table_name, 
             (SELECT COUNT(*) FROM information_schema.columns 
              WHERE table_schema = 'dnexforms' AND information_schema.columns.table_name = t.table_name) as column_count
      FROM information_schema.tables t
      WHERE table_schema = 'dnexforms'
      ORDER BY table_name;
    `;
    
    try {
      const schemaInfoResult = await executeDirectQuery(schemaInfoQuery);
      diagnostics.schema_info = {
        tables: schemaInfoResult.data || [],
        error: schemaInfoResult.error ? JSON.stringify(schemaInfoResult.error) : null
      };
    } catch (schemaInfoErr) {
      diagnostics.schema_info.error = 
        schemaInfoErr instanceof Error ? schemaInfoErr.message : String(schemaInfoErr);
    }

    // Return the complete diagnostics report
    console.log('Database diagnostics completed');
    return NextResponse.json({
      success: true,
      diagnostics,
      recommendations: getRecommendations(diagnostics)
    });
  } catch (err) {
    console.error('Error during database diagnostics:', err);
    return NextResponse.json({
      success: false,
      message: 'Database diagnostics failed',
      error: err instanceof Error ? err.message : String(err),
      partial_diagnostics: diagnostics
    }, { status: 500 });
  }
}

/**
 * Generate recommendations based on diagnostic results
 */
function getRecommendations(diagnostics: any) {
  const recommendations = [];
  
  // Check client connections
  if (!diagnostics.supabase_connection.success && !diagnostics.supabase_admin_connection.success) {
    recommendations.push(
      'Check your Supabase URL and API key in .env.local',
      'Make sure Supabase service is running and accessible',
      'Verify network connectivity from your environment'
    );
  } else if (!diagnostics.supabase_connection.success && diagnostics.supabase_admin_connection.success) {
    recommendations.push(
      'Browser client connection failed but admin client works - use supabaseAdmin for server components',
      'Check your NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local'
    );
  }
  
  if (!diagnostics.schema_exists.success) {
    recommendations.push(
      'Create the "dnexforms" schema in your Supabase database',
      'Run the schema setup scripts from create_forms_tables.sql'
    );
  }
  
  if (!diagnostics.forms_table_exists.success && diagnostics.schema_exists.success) {
    recommendations.push(
      'Create the "forms" table in the dnexforms schema',
      'Run the table creation scripts from create_forms_tables.sql'
    );
  }
  
  if (diagnostics.forms_data_sample.count === 0 && diagnostics.forms_table_exists.success) {
    recommendations.push(
      'Initialize sample data using the "Initialize Sample Forms" button',
      'Verify that you have proper permissions to read from the forms table'
    );
  }
  
  if (!diagnostics.query_methods.direct_query && 
      !diagnostics.query_methods.supabase_client && 
      !diagnostics.query_methods.supabase_admin) {
    recommendations.push(
      'Troubleshoot database access methods - no query methods seem to be working',
      'Check if RLS (Row Level Security) might be blocking access to the tables'
    );
  }
  
  return recommendations;
} 