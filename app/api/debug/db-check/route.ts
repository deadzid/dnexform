import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/database';

/**
 * GET /api/debug/db-check
 * Retrieves table structure information
 */
export async function GET(req: NextRequest) {
  // Get the table name from query params
  const searchParams = req.nextUrl.searchParams;
  const tableName = searchParams.get('table') || 'dnexforms.forms';
  
  // Parse the schema and table name
  const [schemaName, tableNamePart] = tableName.includes('.') 
    ? tableName.split('.') 
    : ['dnexforms', tableName];
  
  try {
    // First check if we can directly access the table
    const { data: checkData, error: checkError } = await supabaseAdmin
      .from(`${schemaName}.${tableNamePart}`)
      .select('*', { count: 'exact', head: true });
    
    if (checkError) {
      return NextResponse.json({
        success: false,
        message: `Table access failed: ${checkError.message}`,
        error: checkError
      }, { status: 500 });
    }
    
    // Now try to get the column information
    // Try direct SQL query without using RPC
    const { data: columnData, error: columnError } = await supabaseAdmin
      .from('_information_schema')
      .select('*')
      .eq('table_schema', schemaName)
      .eq('table_name', tableNamePart);
    
    // If that fails, try to infer columns from the data
    if (columnError || !columnData || columnData.length === 0) {
      // Just try to get the first row and infer columns from it
      const { data: sampleData, error: sampleError } = await supabaseAdmin
        .from(`${schemaName}.${tableNamePart}`)
        .select('*')
        .limit(1);
      
      if (sampleError || !sampleData || sampleData.length === 0) {
        return NextResponse.json({
          success: true,
          message: 'Table exists but no schema information available',
          columns: [],
          tableAccessible: true
        });
      }
      
      // Infer columns from the sample data
      const inferredColumns = Object.keys(sampleData[0]).map(key => ({
        column_name: key,
        data_type: typeof sampleData[0][key],
        is_nullable: 'unknown'
      }));
      
      return NextResponse.json({
        success: true,
        message: 'Table columns inferred from sample data',
        columns: inferredColumns,
        tableAccessible: true
      });
    }
    
    return NextResponse.json({
      success: true,
      message: 'Table columns retrieved successfully',
      columns: columnData,
      tableAccessible: true
    });
  } catch (err) {
    console.error('Error querying table structure:', err);
    return NextResponse.json({
      success: false,
      message: err instanceof Error ? err.message : 'Unknown error',
      error: err
    }, { status: 500 });
  }
}

/**
 * Helper function to check if a table exists
 */
async function checkTable(tableName: string, description: string): Promise<[string, any]> {
  try {
    const { count, error } = await supabaseAdmin
      .from(tableName)
      .select('*', { count: 'exact', head: true });
    
    return [description, {
      exists: !error,
      count: count,
      error: error ? error.message : null
    }];
  } catch (err) {
    return [description, {
      exists: false,
      error: err instanceof Error ? err.message : String(err)
    }];
  }
} 