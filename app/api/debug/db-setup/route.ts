import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';

// SQL to create the execute_sql function
const createExecuteSqlFunction = `
CREATE OR REPLACE FUNCTION execute_sql(query_text TEXT, params TEXT[] DEFAULT '{}')
RETURNS JSONB AS $$
DECLARE
  result JSONB;
BEGIN
  EXECUTE query_text INTO result USING params;
  RETURN result;
EXCEPTION WHEN OTHERS THEN
  RETURN jsonb_build_object(
    'error', SQLERRM,
    'detail', SQLSTATE,
    'query', query_text
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permission
GRANT EXECUTE ON FUNCTION execute_sql(TEXT, TEXT[]) TO service_role;
`;

// SQL to create the check_user_exists function
const createCheckUserFunction = `
CREATE OR REPLACE FUNCTION dnexforms.check_user_exists(user_id UUID)
RETURNS BOOLEAN AS $$
DECLARE
  user_exists BOOLEAN;
BEGIN
  -- Check in the users table
  SELECT EXISTS(SELECT 1 FROM dnexforms.users WHERE id = user_id) INTO user_exists;
  RETURN user_exists;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permission
GRANT EXECUTE ON FUNCTION dnexforms.check_user_exists(UUID) TO service_role;
`;

// Function to debug foreign key relationships
const createDebugFkFunction = `
CREATE OR REPLACE FUNCTION dnexforms.debug_foreign_keys(table_name TEXT)
RETURNS TABLE(
  constraint_name TEXT,
  constraint_type TEXT,
  definition TEXT,
  referenced_table TEXT
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    con.conname::TEXT AS constraint_name,
    CASE con.contype
      WHEN 'p' THEN 'primary key'
      WHEN 'f' THEN 'foreign key'
      WHEN 'u' THEN 'unique'
      ELSE con.contype::TEXT
    END AS constraint_type,
    pg_get_constraintdef(con.oid)::TEXT AS definition,
    ccu.table_name::TEXT AS referenced_table
  FROM
    pg_constraint con
    JOIN pg_class rel ON rel.oid = con.conrelid
    JOIN pg_namespace nsp ON nsp.oid = rel.relnamespace
    LEFT JOIN information_schema.constraint_column_usage ccu ON
      con.conname = ccu.constraint_name AND
      nsp.nspname = ccu.constraint_schema
  WHERE
    rel.relname = table_name
    AND nsp.nspname = 'dnexforms'
  ORDER BY con.contype;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permission
GRANT EXECUTE ON FUNCTION dnexforms.debug_foreign_keys(TEXT) TO service_role;
`;

export async function GET() {
  try {
    // Execute the SQL to create functions
    const executeSqlResult = await supabaseAdmin.rpc('execute_sql', {
      query_text: createExecuteSqlFunction
    });
    
    const checkUserResult = await supabaseAdmin.rpc('execute_sql', {
      query_text: createCheckUserFunction
    });
    
    const debugFkResult = await supabaseAdmin.rpc('execute_sql', {
      query_text: createDebugFkFunction
    });
    
    return NextResponse.json({
      success: true,
      message: 'Database debugging functions installed',
      results: {
        executeSql: executeSqlResult.error ? executeSqlResult.error : 'Success',
        checkUser: checkUserResult.error ? checkUserResult.error : 'Success',
        debugFk: debugFkResult.error ? debugFkResult.error : 'Success'
      }
    });
  } catch (error) {
    console.error('Error setting up debug functions:', error);
    return NextResponse.json({
      success: false,
      message: 'Failed to install database debugging functions',
      error: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
} 