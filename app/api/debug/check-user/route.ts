import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');

    if (!userId) {
      return NextResponse.json({
        success: false,
        message: 'User ID is required',
      }, { status: 400 });
    }

    // Try to query from the users table directly
    const { data: userData, error: userError } = await supabaseAdmin
      .from('users')
      .select('id, email, role')
      .eq('id', userId)
      .limit(1)
      .single();

    // If that fails, try the schema-qualified table
    if (userError) {
      const { data: schemaData, error: schemaError } = await supabaseAdmin
        .from('dnexforms.users')
        .select('id, email, role')
        .eq('id', userId)
        .limit(1)
        .single();

      if (schemaError) {
        // Last attempt - direct SQL query
        const { data: sqlData, error: sqlError } = await supabaseAdmin.rpc(
          'check_user_exists',
          { user_id: userId }
        );

        if (sqlError) {
          return NextResponse.json({
            success: false,
            exists: false,
            message: 'User not found in any user table',
            errors: {
              userError: userError.message,
              schemaError: schemaError.message,
              sqlError: sqlError.message,
            },
          });
        }
        
        return NextResponse.json({
          success: true,
          exists: Boolean(sqlData),
          source: 'rpc',
          data: sqlData,
        });
      }
      
      return NextResponse.json({
        success: true,
        exists: Boolean(schemaData),
        source: 'schema',
        data: schemaData,
      });
    }

    return NextResponse.json({
      success: true,
      exists: Boolean(userData),
      source: 'direct',
      data: userData,
    });
  } catch (error) {
    console.error('Error checking user:', error);
    return NextResponse.json({
      success: false,
      message: 'Failed to check user',
      error: error instanceof Error ? error.message : 'Unknown error',
    }, { status: 500 });
  }
} 