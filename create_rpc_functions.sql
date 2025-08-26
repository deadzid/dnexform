-- Create RPC functions for database operations
-- These functions are required for the executeDirectQuery function in database.ts

-- First ensure the schema exists
CREATE SCHEMA IF NOT EXISTS dnexforms;

-- Set the search path to the dnexforms schema
SET search_path TO dnexforms;

-- Function to execute a SQL query and return results
-- This is used by the executeDirectQuery function
CREATE OR REPLACE FUNCTION dnexforms.exec_query(query_text TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    result JSONB;
BEGIN
    -- Execute the query and return results as JSON
    EXECUTE 'SELECT array_to_json(array_agg(row_to_json(t))) FROM (' || query_text || ') t' INTO result;
    RETURN result;
EXCEPTION
    WHEN OTHERS THEN
        RETURN jsonb_build_object(
            'error', SQLERRM,
            'code', SQLSTATE,
            'query', query_text
        );
END;
$$;

-- Alternative function names for the same functionality
CREATE OR REPLACE FUNCTION dnexforms.execute_sql(sql TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    RETURN dnexforms.exec_query(sql);
EXCEPTION
    WHEN OTHERS THEN
        RETURN jsonb_build_object(
            'error', SQLERRM,
            'code', SQLSTATE,
            'query', sql
        );
END;
$$;

-- Backward compatibility alias
CREATE OR REPLACE FUNCTION dnexforms.query_wrapper(sql_string TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    RETURN dnexforms.exec_query(sql_string);
EXCEPTION
    WHEN OTHERS THEN
        RETURN jsonb_build_object(
            'error', SQLERRM,
            'code', SQLSTATE,
            'query', sql_string
        );
END;
$$;

-- Grant execute permissions to the functions
GRANT EXECUTE ON FUNCTION dnexforms.exec_query(TEXT) TO service_role;
GRANT EXECUTE ON FUNCTION dnexforms.execute_sql(TEXT) TO service_role;
GRANT EXECUTE ON FUNCTION dnexforms.query_wrapper(TEXT) TO service_role;

-- Add comment to functions
COMMENT ON FUNCTION dnexforms.exec_query IS 'Execute a SQL query and return JSON results (used by the executeDirectQuery function)';
COMMENT ON FUNCTION dnexforms.execute_sql IS 'Alias for exec_query';
COMMENT ON FUNCTION dnexforms.query_wrapper IS 'Alias for exec_query (used by older versions of the code)';

-- Create the exec_query function in the public schema (this is where Supabase looks for RPC functions)
CREATE OR REPLACE FUNCTION public.exec_query(query_text TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    result JSONB;
BEGIN
    -- Execute the query and return results as JSON
    EXECUTE 'SELECT array_to_json(array_agg(row_to_json(t))) FROM (' || query_text || ') t' INTO result;
    RETURN result;
EXCEPTION
    WHEN OTHERS THEN
        RETURN jsonb_build_object(
            'error', SQLERRM,
            'code', SQLSTATE,
            'query', query_text
        );
END;
$$;

-- Create a convenience function to execute SQL directly
CREATE OR REPLACE FUNCTION public.execute_sql(sql TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    result JSONB;
BEGIN
    EXECUTE sql;
    RETURN jsonb_build_object(
        'success', true,
        'message', 'SQL executed successfully'
    );
EXCEPTION
    WHEN OTHERS THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', SQLERRM,
            'code', SQLSTATE,
            'sql', sql
        );
END;
$$;

-- Create a wrapper function that can call either exec_query or execute_sql based on the SQL type
CREATE OR REPLACE FUNCTION public.query_wrapper(sql TEXT, is_query BOOLEAN DEFAULT TRUE)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    IF is_query THEN
        RETURN public.exec_query(sql);
    ELSE
        RETURN public.execute_sql(sql);
    END IF;
EXCEPTION
    WHEN OTHERS THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', SQLERRM,
            'code', SQLSTATE,
            'sql', sql
        );
END;
$$;

-- Function to create a user session atomically
CREATE OR REPLACE FUNCTION dnexforms.create_user_session(
  p_token TEXT,
  p_user_id UUID,
  p_expires_at TIMESTAMPTZ
) RETURNS VOID AS $$
BEGIN
  -- Delete any existing sessions for this user
  DELETE FROM dnexforms.users_sessions
  WHERE user_id = p_user_id;
  
  -- Create new session
  INSERT INTO dnexforms.users_sessions (
    token,
    user_id,
    expires_at,
    created_at
  ) VALUES (
    p_token,
    p_user_id,
    p_expires_at,
    NOW()
  );
END;
$$ LANGUAGE plpgsql; 