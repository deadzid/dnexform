import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';

/**
 * GET /api/debug/setup-tables
 * Create the basic database tables if they don't exist
 */
export async function GET() {
  try {
    // Create schema if it doesn't exist
    const createSchemaSQL = `
      CREATE SCHEMA IF NOT EXISTS dnexforms;
    `;
    
    const createFormsTable = `
      CREATE TABLE IF NOT EXISTS dnexforms.forms (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        title TEXT NOT NULL,
        description TEXT,
        category TEXT NOT NULL CHECK (category IN ('admin', 'hr', 'finance', 'mis')),
        schema_user JSONB NOT NULL DEFAULT '{}'::jsonb,
        schema_non_financial JSONB NOT NULL DEFAULT '{}'::jsonb,
        schema_financial JSONB NOT NULL DEFAULT '{}'::jsonb,
        schema_document JSONB NOT NULL DEFAULT '{}'::jsonb,
        schema_approver JSONB NOT NULL DEFAULT '{}'::jsonb,
        status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'draft')),
        created_by TEXT NOT NULL,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      );
    `;
    
    // Execute the schema creation
    const { data: schemaData, error: schemaError } = await supabaseAdmin.rpc('execute_sql', { 
      sql: createSchemaSQL 
    });
    
    if (schemaError) {
      return NextResponse.json({
        success: false,
        message: 'Failed to create schema',
        error: schemaError
      }, { status: 500 });
    }
    
    // Execute the table creation
    const { data: tableData, error: tableError } = await supabaseAdmin.rpc('execute_sql', { 
      sql: createFormsTable 
    });
    
    if (tableError) {
      return NextResponse.json({
        success: false,
        message: 'Failed to create forms table',
        error: tableError
      }, { status: 500 });
    }
    
    // Test if the table was created
    const testQuery = `
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'dnexforms' 
        AND table_name = 'forms'
      ) as table_exists;
    `;
    
    const { data: testData, error: testError } = await supabaseAdmin.rpc('exec_query', {
      query_text: testQuery
    });
    
    if (testError) {
      return NextResponse.json({
        success: false,
        message: 'Failed to verify table creation',
        error: testError
      }, { status: 500 });
    }
    
    const tableExists = testData && testData[0]?.table_exists;
    
    return NextResponse.json({
      success: true,
      schema_created: !schemaError,
      tables_created: !tableError,
      table_exists: tableExists,
      message: tableExists ? 'dnexforms.forms table exists' : 'Table creation may have failed'
    });
  } catch (error) {
    console.error('Error in setup-tables API route:', error);
    
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : String(error),
      message: 'Failed to set up database tables'
    }, { status: 500 });
  }
} 