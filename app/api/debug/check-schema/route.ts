import { NextRequest, NextResponse } from 'next/server';
import { executeDirectQuery } from '@/lib/database';

/**
 * API endpoint for retrieving database schema information
 * Used by the CRUD debugger to display table structures
 */
export async function GET(request: NextRequest) {
  try {
    // Query to get table and column information from the database
    const query = `
      SELECT 
        t.table_name,
        array_agg(jsonb_build_object(
          'column_name', c.column_name,
          'data_type', c.data_type,
          'is_nullable', c.is_nullable
        ) ORDER BY c.ordinal_position) as columns
      FROM 
        information_schema.tables t
      JOIN 
        information_schema.columns c ON t.table_name = c.table_name AND t.table_schema = c.table_schema
      WHERE 
        t.table_schema = 'dnexforms'
        AND t.table_type = 'BASE TABLE'
      GROUP BY 
        t.table_name
      ORDER BY 
        t.table_name;
    `;

    const result = await executeDirectQuery(query);

    if (!result.success) {
      return NextResponse.json({
        success: false,
        message: 'Failed to retrieve schema information',
        error: result.error || result.message
      }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      data: result.data,
      message: 'Schema information retrieved successfully'
    });
  } catch (error) {
    console.error('Error retrieving schema information:', error);
    return NextResponse.json({
      success: false,
      message: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
} 