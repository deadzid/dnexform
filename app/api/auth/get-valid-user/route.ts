import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';

export async function GET() {
  try {
    // Try direct SQL first to avoid schema issues
    const sql = `
      -- Try users table with explicit schema
      SELECT id FROM dnexforms.users 
      LIMIT 1;
      
      -- Try sessions table with explicit schema
      SELECT user_id FROM dnexforms.sessions 
      LIMIT 1;
    `;

    const { data: sqlData, error: sqlError } = await supabaseAdmin.rpc('execute_sql', {
      query_text: sql
    });

    if (!sqlError && sqlData && sqlData.length > 0) {
      const userId = sqlData[0]?.id || sqlData[1]?.user_id;
      if (userId) {
        return NextResponse.json({
          success: true,
          userId: userId,
          source: 'sql_query',
          data: sqlData
        });
      }
    }

    // Try alternative direct query approaches
    const explicitSql = `
      -- Get the most recent user ID using fully qualified table names
      SELECT id 
      FROM "dnexforms"."users" 
      ORDER BY created_at DESC 
      LIMIT 1;
    `;

    const { data: explicitData, error: explicitError } = await supabaseAdmin.rpc('execute_sql', {
      query_text: explicitSql
    });

    if (!explicitError && explicitData && explicitData.length > 0 && explicitData[0]?.id) {
      return NextResponse.json({
        success: true,
        userId: explicitData[0].id,
        source: 'explicit_sql'
      });
    }

    // Last approach - try a completely fixed ID (only as a fallback)
    // This is a hardcoded ID that should only be used as a last resort
    const fallbackUserId = "550e8400-e29b-41d4-a716-446655440000";
    
    // Try creating this fallback user if it doesn't exist
    const createSql = `
      INSERT INTO dnexforms.users (
        id, email, role, created_at, updated_at
      ) VALUES (
        '${fallbackUserId}',
        'system@example.com',
        'admin',
        NOW(),
        NOW()
      )
      ON CONFLICT (id) DO NOTHING
      RETURNING id;
    `;
    
    const { data: createData, error: createError } = await supabaseAdmin.rpc('execute_sql', {
      query_text: createSql
    });
    
    if (!createError) {
      return NextResponse.json({
        success: true,
        userId: fallbackUserId,
        source: 'fallback_user',
        created: Boolean(createData && createData.length > 0)
      });
    }

    // If all attempts failed, return an error with details
    return NextResponse.json({
      success: false,
      message: 'No valid user ID found in any table',
      debug: {
        sqlError,
        explicitError,
        createError,
        sqlData,
        explicitData,
        createData
      }
    }, { status: 404 });
  } catch (error) {
    console.error('Error getting valid user ID:', error);
    return NextResponse.json({
      success: false,
      message: 'Failed to get valid user ID',
      error: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
} 