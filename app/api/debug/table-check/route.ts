import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { DB_TABLES } from '@/lib/database';

/**
 * GET /api/debug/table-check
 * Debug endpoint to check table existence and accessibility
 */
export async function GET() {
  const results: Record<string, any> = {
    timestamp: new Date().toISOString(),
    tables: {},
    environment: {
      supabase_url: process.env.NEXT_PUBLIC_SUPABASE_URL ? "Set" : "Missing",
      service_key: process.env.SUPABASE_SERVICE_ROLE_KEY ? "Set" : "Missing",
    }
  };

  // Check if the 'dnexforms' schema exists
  try {
    const { data: schemaData, error: schemaError } = await supabaseAdmin
      .rpc('exec_sql', { 
        query_text: 'SELECT schema_name FROM information_schema.schemata WHERE schema_name = \'dnexforms\''
      });
    
    results.schema_check = {
      exists: schemaData && schemaData.length > 0,
      error: schemaError ? schemaError.message : null
    };
  } catch (err) {
    results.schema_check = {
      exists: false,
      error: err instanceof Error ? err.message : String(err)
    };
  }

  // List all tables in the information schema to see what's actually there
  try {
    const { data: tablesData, error: tablesError } = await supabaseAdmin
      .rpc('exec_sql', { 
        query_text: `
          SELECT table_schema, table_name 
          FROM information_schema.tables 
          WHERE table_schema IN ('public', 'dnexforms')
          ORDER BY table_schema, table_name
        `
      });
    
    results.available_tables = {
      data: tablesData,
      error: tablesError ? tablesError.message : null
    };
  } catch (err) {
    results.available_tables = {
      data: [],
      error: err instanceof Error ? err.message : String(err)
    };
  }

  // Check each table
  for (const [tableName, tableValue] of Object.entries(DB_TABLES)) {
    try {
      const { data, error } = await supabaseAdmin
        .from(tableValue.replace('dnexforms.', ''))
        .select('count(*)', { count: 'exact', head: true });
      
      results.tables[tableName] = {
        exists: !error,
        count: data,
        error: error ? error.message : null,
        detailed_error: error || null,
        table_path: tableValue
      };
    } catch (err) {
      results.tables[tableName] = {
        exists: false,
        error: err instanceof Error ? err.message : String(err),
        table_path: tableValue
      };
    }
  }

  // Also try direct access with schema qualifier
  for (const [tableName, tableValue] of Object.entries(DB_TABLES)) {
    try {
      const { data, error } = await supabaseAdmin
        .from(tableValue)
        .select('count(*)', { count: 'exact', head: true });
      
      results.tables[`${tableName}_qualified`] = {
        exists: !error,
        count: data,
        error: error ? error.message : null,
        table_path: tableValue
      };
    } catch (err) {
      results.tables[`${tableName}_qualified`] = {
        exists: false,
        error: err instanceof Error ? err.message : String(err),
        table_path: tableValue
      };
    }
  }

  // Perform a direct SQL query to check permissions
  try {
    const { data, error } = await supabaseAdmin
      .rpc('exec_sql', { 
        query_text: 'SELECT COUNT(*) FROM dnexforms.users' 
      });
    
    results.direct_sql = {
      success: !error,
      data: data,
      error: error ? error.message : null
    };
  } catch (err) {
    results.direct_sql = {
      success: false,
      error: err instanceof Error ? err.message : String(err)
    };
  }

  // Add suggestions based on the diagnostic results
  results.suggestions = [];
  
  if (!results.schema_check.exists) {
    results.suggestions.push("Create the 'dnexforms' schema in your database");
  }
  
  const missingTables = Object.entries(results.tables)
    .filter(([key, value]) => !(value as any).exists && !key.includes('_qualified'))
    .map(([key]) => key);
  
  if (missingTables.length > 0) {
    results.suggestions.push(`Create missing tables: ${missingTables.join(', ')}`);
    results.suggestions.push("Run the SQL scripts in create_forms_tables.sql and create_user_profiles.sql");
  }
  
  if (Object.values(results.tables).some((table: any) => table.error?.includes('permission denied'))) {
    results.suggestions.push("Grant appropriate permissions to the tables for the Supabase service role");
    results.suggestions.push("See database_permissions_setup.sql for example grants");
  }

  return NextResponse.json(results);
} 