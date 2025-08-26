import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { executeDirectQuery } from '@/lib/database';

/**
 * API Route for executing SQL directly for debugging purposes
 */
export async function POST(request: NextRequest) {
  try {
    const { sql, params } = await request.json();
    
    if (!sql) {
      return NextResponse.json({
        success: false,
        message: 'SQL query is required',
      }, { status: 400 });
    }
    
    console.log('Executing SQL:', sql);
    
    // Execute the SQL
    const { data, error } = await supabaseAdmin.rpc('execute_sql', { 
      query_text: sql,
      params: params || []
    });
    
    if (error) {
      return NextResponse.json({
        success: false,
        message: 'Error executing SQL',
        error: error.message,
        hint: 'Make sure the execute_sql function exists in your database',
      }, { status: 500 });
    }
    
    return NextResponse.json({
      success: true,
      data,
    });
  } catch (error) {
    console.error('Error executing SQL:', error);
    return NextResponse.json({
      success: false,
      message: 'Failed to execute SQL',
      error: error instanceof Error ? error.message : 'Unknown error',
    }, { status: 500 });
  }
}

/**
 * Test endpoint to insert dummy form data
 */
export async function GET() {
  return NextResponse.json({
    success: true,
    message: 'Use POST to execute SQL',
    example: {
      sql: 'SELECT * FROM dnexforms.users WHERE id = $1',
      params: ['some-uuid-here']
    },
    note: 'This endpoint requires the execute_sql function to be created in your database'
  });
} 