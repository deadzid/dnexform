-- Grant permissions for information schema access
-- These permissions are needed for table statistics and metadata queries

-- Grant comprehensive permissions for dnexforms schema
-- Based on Supabase documentation for custom schemas

-- Create schema if not exists
CREATE SCHEMA IF NOT EXISTS dnexforms;

-- Grant schema usage
GRANT USAGE ON SCHEMA dnexforms TO anon, authenticated, service_role;

-- Grant permissions on all existing objects
GRANT ALL ON ALL TABLES IN SCHEMA dnexforms TO anon, authenticated, service_role;
GRANT ALL ON ALL ROUTINES IN SCHEMA dnexforms TO anon, authenticated, service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA dnexforms TO anon, authenticated, service_role;

-- Set default privileges for future objects
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA dnexforms 
GRANT ALL ON TABLES TO anon, authenticated, service_role;

ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA dnexforms 
GRANT ALL ON ROUTINES TO anon, authenticated, service_role;

ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA dnexforms 
GRANT ALL ON SEQUENCES TO anon, authenticated, service_role;

-- Grant access to pg_catalog functions needed for table statistics
-- Only grant EXECUTE on regclass and bigint signatures (never oid)
GRANT EXECUTE ON FUNCTION pg_catalog.pg_table_size(regclass) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION pg_catalog.pg_indexes_size(regclass) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION pg_catalog.pg_total_relation_size(regclass) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION pg_catalog.pg_size_pretty(bigint) TO anon, authenticated, service_role;

-- Revoke any EXECUTE on oid signatures for safety (will not error if not present)
REVOKE EXECUTE ON FUNCTION pg_catalog.pg_table_size(oid) FROM anon, authenticated, service_role;
REVOKE EXECUTE ON FUNCTION pg_catalog.pg_indexes_size(oid) FROM anon, authenticated, service_role;
REVOKE EXECUTE ON FUNCTION pg_catalog.pg_total_relation_size(oid) FROM anon, authenticated, service_role;

-- Create a simple function to test schema access
CREATE OR REPLACE FUNCTION dnexforms.check_schema_access()
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = dnexforms, pg_catalog, public
AS $$
DECLARE
    schema_exists boolean;
BEGIN
    SELECT EXISTS (
        SELECT 1 
        FROM information_schema.schemata 
        WHERE schema_name = 'dnexforms'
    ) INTO schema_exists;
    
    RETURN schema_exists;
END;
$$;

-- Create a function to get table list
CREATE OR REPLACE FUNCTION dnexforms.get_tables()
RETURNS TABLE (
    table_name text,
    table_type text,
    row_estimate bigint
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = dnexforms, pg_catalog, public
AS $$
BEGIN
    RETURN QUERY
    SELECT 
        c.relname::text as table_name,
        CASE c.relkind 
            WHEN 'r' THEN 'table'
            WHEN 'v' THEN 'view'
            WHEN 'm' THEN 'materialized view'
            ELSE c.relkind::text
        END as table_type,
        c.reltuples::bigint as row_estimate
    FROM pg_class c
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'dnexforms'
    AND c.relkind IN ('r', 'v', 'm');
END;
$$;

-- Create a function to get table statistics
CREATE OR REPLACE FUNCTION dnexforms.get_table_stats(p_table_name text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = dnexforms, pg_catalog, public
AS $$
DECLARE
    result jsonb;
    full_table_name text;
BEGIN
    -- Construct the full table name
    full_table_name := 'dnexforms.' || p_table_name;

    SELECT jsonb_build_object(
        'table_name', p_table_name,
        'row_count', (SELECT c.reltuples::bigint FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace 
                     WHERE n.nspname = 'dnexforms' AND c.relname = p_table_name),
        'total_size', pg_total_relation_size(full_table_name::regclass),
        'table_size', pg_table_size(full_table_name::regclass),
        'index_size', pg_indexes_size(full_table_name::regclass),
        'total_size_pretty', pg_size_pretty(pg_total_relation_size(full_table_name::regclass)),
        'table_size_pretty', pg_size_pretty(pg_table_size(full_table_name::regclass)),
        'index_size_pretty', pg_size_pretty(pg_indexes_size(full_table_name::regclass)),
        'last_vacuum', stats.last_vacuum,
        'last_autovacuum', stats.last_autovacuum,
        'last_analyze', stats.last_analyze,
        'last_autoanalyze', stats.last_autoanalyze
    )
    FROM pg_stat_user_tables stats
    WHERE stats.schemaname = 'dnexforms'
    AND stats.relname = p_table_name
    INTO result;
    
    RETURN result;
END;
$$;

-- Grant execute permissions on functions
GRANT EXECUTE ON FUNCTION dnexforms.check_schema_access() TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION dnexforms.get_tables() TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION dnexforms.get_table_stats(text) TO anon, authenticated, service_role;

-- Add comments to functions
COMMENT ON FUNCTION dnexforms.check_schema_access IS 'Simple function to test schema access';
COMMENT ON FUNCTION dnexforms.get_tables IS 'Function to list tables in the dnexforms schema';
COMMENT ON FUNCTION dnexforms.get_table_stats IS 'Function to get table statistics';

-- Note: Make sure to add 'dnexforms' to the exposed schemas in your Supabase API settings
-- Dashboard -> Settings -> API -> "Exposed schemas"

-- Grant access to pg_catalog for table statistics
GRANT USAGE ON SCHEMA pg_catalog TO anon;
GRANT USAGE ON SCHEMA pg_catalog TO authenticated;
GRANT USAGE ON SCHEMA pg_catalog TO service_role;

-- Grant select on specific pg_catalog views needed for table stats
GRANT SELECT ON pg_catalog.pg_stat_user_tables TO anon;
GRANT SELECT ON pg_catalog.pg_stat_user_tables TO authenticated;
GRANT SELECT ON pg_catalog.pg_stat_user_tables TO service_role;

GRANT SELECT ON pg_catalog.pg_class TO anon;
GRANT SELECT ON pg_catalog.pg_class TO authenticated;
GRANT SELECT ON pg_catalog.pg_class TO service_role;

GRANT SELECT ON pg_catalog.pg_namespace TO anon;
GRANT SELECT ON pg_catalog.pg_namespace TO authenticated;
GRANT SELECT ON pg_catalog.pg_namespace TO service_role;

-- Grant execute on specific functions needed for table stats
GRANT EXECUTE ON FUNCTION pg_catalog.pg_table_size(oid) TO anon;
GRANT EXECUTE ON FUNCTION pg_catalog.pg_table_size(oid) TO authenticated;
GRANT EXECUTE ON FUNCTION pg_catalog.pg_table_size(oid) TO service_role;

GRANT EXECUTE ON FUNCTION pg_catalog.pg_indexes_size(oid) TO anon;
GRANT EXECUTE ON FUNCTION pg_catalog.pg_indexes_size(oid) TO authenticated;
GRANT EXECUTE ON FUNCTION pg_catalog.pg_indexes_size(oid) TO service_role;

GRANT EXECUTE ON FUNCTION pg_catalog.pg_total_relation_size(oid) TO anon;
GRANT EXECUTE ON FUNCTION pg_catalog.pg_total_relation_size(oid) TO authenticated;
GRANT EXECUTE ON FUNCTION pg_catalog.pg_total_relation_size(oid) TO service_role;

-- Ensure RLS is disabled for system tables (if needed)
ALTER TABLE IF EXISTS dnexforms.admin_settings DISABLE ROW LEVEL SECURITY; 