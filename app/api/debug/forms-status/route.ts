import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';

/**
 * GET /api/debug/forms-status
 * Check the forms table status in the dnexforms schema
 */
export async function GET() {
  const results: Record<string, any> = {};
  
  try {
    // First check if the schema exists
    const schemaQuery = `
      SELECT EXISTS (
        SELECT FROM information_schema.schemata 
        WHERE schema_name = 'dnexforms'
      ) as schema_exists;
    `;
    
    const { data: schemaData, error: schemaError } = await supabaseAdmin.rpc('exec_query', {
      query_text: schemaQuery
    });
    
    if (schemaError) {
      return NextResponse.json({
        success: false,
        message: 'Failed to check schema',
        error: schemaError
      }, { status: 500 });
    }
    
    const schemaExists = schemaData && schemaData[0]?.schema_exists;
    
    // Check if the forms table exists
    const tableQuery = `
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'dnexforms' 
        AND table_name = 'forms'
      ) as table_exists;
    `;
    
    const { data: tableData, error: tableError } = await supabaseAdmin.rpc('exec_query', {
      query_text: tableQuery
    });
    
    if (tableError) {
      return NextResponse.json({
        success: false,
        message: 'Failed to check table',
        error: tableError
      }, { status: 500 });
    }
    
    console.log('Table data:', tableData);
    const tableExists = tableData?.[0]?.table_exists === true;
    
    // If table exists, check its structure
    let columns = [];
    let rowCount = 0;
    let tableRows = [];
    
    if (tableExists) {
      // Get columns
      const columnsQuery = `
        SELECT column_name, data_type, is_nullable 
        FROM information_schema.columns 
        WHERE table_schema = 'dnexforms' 
        AND table_name = 'forms';
      `;
      
      const { data: columnsData, error: columnsError } = await supabaseAdmin.rpc('exec_query', {
        query_text: columnsQuery
      });
      
      if (!columnsError) {
        columns = columnsData || [];
      }
      
      // Count rows
      const countQuery = `
        SELECT COUNT(*) as row_count FROM dnexforms.forms;
      `;
      
      const { data: countData, error: countError } = await supabaseAdmin.rpc('exec_query', {
        query_text: countQuery
      });
      
      if (!countError && countData && countData[0]) {
        rowCount = countData[0].row_count;
      }
      
      // Get sample data if any exists
      if (rowCount > 0) {
        const rowsQuery = `
          SELECT id, title, description, category, created_by, created_at 
          FROM dnexforms.forms 
          LIMIT 5;
        `;
        
        const { data: rowsData, error: rowsError } = await supabaseAdmin.rpc('exec_query', {
          query_text: rowsQuery
        });
        
        if (!rowsError) {
          tableRows = rowsData || [];
        }
      }
    }
    
    return NextResponse.json({
      success: true,
      schema_exists: schemaExists,
      table_exists: tableExists,
      columns,
      row_count: rowCount,
      sample_rows: tableRows,
      message: tableExists 
        ? `The forms table exists with ${rowCount} rows` 
        : 'The forms table does not exist'
    });
  } catch (error) {
    console.error('Error in forms-status API:', error);
    
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : String(error),
      message: 'Failed to check forms table status'
    }, { status: 500 });
  }
} 