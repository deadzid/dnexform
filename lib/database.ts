import { createClient } from '@supabase/supabase-js';

// Environment variables
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

// Check if environment variables are set
const hasValidConfig = supabaseUrl && supabaseAnonKey && supabaseUrl.length > 0 && supabaseAnonKey.length > 0;

// FORCE REAL CLIENT: DO NOT USE MOCK
if (!hasValidConfig) {
  console.error('CRITICAL ERROR: Missing Supabase environment variables in .env.local file');
  console.error('NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY must be set');
  console.error('Application will not function correctly without these variables');
  // We'll still create clients but they'll fail properly instead of using mocks
}

/**
 * Browser-side Supabase client (for client components)
 */
export const supabaseClient = createClient(supabaseUrl, supabaseAnonKey);

/**
 * Server-side Supabase client with admin privileges
 * Use this for sensitive operations requiring admin access
 */
export const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

/**
 * Function to get database tables information
 * @returns Array of table statistics 
 */
export async function getTableStats() {
  try {
    // Query information_schema to get table statistics
    const { data, error } = await supabaseAdmin
      .from('information_schema.tables')
      .select('table_name, table_schema')
      .eq('table_schema', 'public')
      .order('table_name');
    
    if (error) throw error;
    
    // For each table, get the row count
    if (data) {
      const statsPromises = data.map(async (table) => {
        const count = await getTableCount(table.table_name);
        return {
          table_name: table.table_name,
          row_count: count
        };
      });
      
      return Promise.all(statsPromises);
    }
    
    return [];
  } catch (error) {
    console.error('Error getting table statistics:', error);
    return [];
  }
}

/**
 * Get count of records in a specific table
 * @param tableName Table name to count records from
 * @returns Count of records or 0 if error
 */
export async function getTableCount(tableName: string) {
  try {
    const { count, error } = await supabaseAdmin
      .from(tableName)
      .select('*', { count: 'exact', head: true });
    
    if (error) throw error;
    return count || 0;
  } catch (error) {
    console.error(`Error counting records in ${tableName}:`, error);
    return 0;
  }
}

/**
 * Function to execute a custom SQL query
 * @param query SQL query to execute
 * @returns Query result or empty array if error
 */
export async function executeQuery(query: string) {
  try {
    // For security, this should be carefully used with parameterized queries
    // This is a simplified version
    const { data, error } = await supabaseAdmin.rpc('exec_sql', { sql_query: query });
    
    if (error) throw error;
    return data || [];
  } catch (error) {
    console.error('Error executing query:', error);
    return [];
  }
}

/**
 * Check database connection health
 * @returns Object with connection status and details
 */
export async function checkDatabaseConnection() {
  try {
    // Simple query to check if database is responsive
    const startTime = Date.now();
    
    // Step 1: Check basic connectivity with a simple query
    const basicCheck = {
      url_configured: !!supabaseUrl && supabaseUrl.length > 10,
      anon_key_configured: !!supabaseAnonKey && supabaseAnonKey.length > 10, 
      service_key_configured: !!supabaseServiceKey && supabaseServiceKey.length > 10,
      timestamp: new Date().toISOString(),
      environment: process.env.NODE_ENV || 'unknown'
    };

    // Step 2: Test connectivity with multiple approaches
    let connectionResult = null;
    let error = null;
    
    // Try method 1: Direct table access
    try {
      const { data, error: connError } = await supabaseAdmin
        .from('pg_database')
        .select('datname')
        .limit(1);
      
      if (!connError) {
        connectionResult = {
          method: 'direct_table_access',
          success: true,
          data: data
        };
      } else {
        error = connError;
      }
    } catch (connErr) {
      // Method 1 failed, continue to next method
    }
    
    // If first method failed, try method 2: RPC call
    if (!connectionResult) {
      try {
        const { data, error: rpcError } = await supabaseAdmin.rpc('exec_query', {
          query_text: 'SELECT current_database() as database'
        });
        
        if (!rpcError) {
          connectionResult = {
            method: 'rpc_call',
            success: true,
            data: data
          };
        } else if (!error) {
          error = rpcError;
        }
      } catch (rpcErr) {
        // Method 2 failed, continue to method 3
      }
    }
    
    // If still no success, try method 3: Basic test query
    if (!connectionResult) {
      try {
        const { data, error: basicError } = await supabaseAdmin
          .from('users')
          .select('count(*)', { count: 'exact', head: true });
        
        if (!basicError) {
          connectionResult = {
            method: 'basic_table_query',
            success: true,
            data: { count: data }
          };
        } else if (!error) {
          error = basicError;
        }
      } catch (basicErr) {
        if (!error) {
          error = basicErr instanceof Error 
            ? { message: basicErr.message, name: basicErr.name } 
            : { message: 'Unknown error', name: 'Error' };
        }
      }
    }
    
    const responseTime = Date.now() - startTime;
    
    if (!connectionResult) {
      // All methods failed
      return {
        status: 'error',
        message: error ? error.message : 'Failed to connect to database after multiple attempts',
        details: error,
        responseTime: `${responseTime}ms`,
        config_check: basicCheck,
        error_type: 'connection',
        attempted_methods: ['direct_table_access', 'rpc_call', 'basic_table_query'],
        suggestions: [
          "Check if the Supabase URL is correct",
          "Verify the service role key has proper permissions",
          "Ensure the database is online and accessible",
          "Check if a firewall is blocking connections",
          "Verify your .env.local file has the correct configuration"
        ]
      };
    }
    
    // Success path - try to get additional database details
    let dbDetails = null;
    try {
      const dbDetailsQuery = `
        SELECT 
          current_database() as database_name,
          current_user as current_user,
          current_timestamp as server_time,
          version() as postgres_version
      `;
      
      const dbDetailsResult = await executeDirectQuery(dbDetailsQuery);
      if (!dbDetailsResult.error && dbDetailsResult.data && Array.isArray(dbDetailsResult.data)) {
        dbDetails = dbDetailsResult.data[0];
      }
    } catch (detailsError) {
      console.warn('Failed to get database details:', detailsError);
    }
    
    // Try to get connection count
    let activeConnections = 'Unknown';
    let connectionDetails = null;
    try {
      const connectionQuery = `
        SELECT 
          count(*) as total_connections,
          count(*) FILTER (WHERE state = 'active') as active_connections,
          count(*) FILTER (WHERE state = 'idle') as idle_connections
        FROM 
          pg_stat_activity
      `;
      
      const connResult = await executeDirectQuery(connectionQuery);
      if (!connResult.error && connResult.data && Array.isArray(connResult.data)) {
        connectionDetails = connResult.data[0];
        activeConnections = connectionDetails.total_connections;
      }
    } catch (e) {
      activeConnections = 'Access denied';
    }
    
    return {
      status: 'connected',
      message: 'Database connection successful',
      responseTime: `${responseTime}ms`,
      connection_method: connectionResult.method,
      activeConnections,
      connection_details: connectionDetails,
      db_info: dbDetails,
      config_check: basicCheck
    };
  } catch (error: any) {
    // Enhanced error details
    const errorDetails = {
      message: error.message || 'Unknown connection error',
      name: error.name,
      stack: error.stack ? error.stack.split('\n').slice(0, 3).join('\n') : null,
      code: error.code,
      supabase_url_valid: supabaseUrl && supabaseUrl.startsWith('https://'),
      keys_configured: {
        anon_key: !!supabaseAnonKey && supabaseAnonKey.length > 10,
        service_key: !!supabaseServiceKey && supabaseServiceKey.length > 10
      }
    };
    
    console.error('Database connection check failed:', error);
    
    return {
      status: 'error',
      message: error.message || 'Unknown connection error',
      error_type: 'exception',
      details: errorDetails,
      responseTime: null,
      config_check: {
        url_configured: !!supabaseUrl && supabaseUrl.length > 10,
        anon_key_configured: !!supabaseAnonKey && supabaseAnonKey.length > 10,
        service_key_configured: !!supabaseServiceKey && supabaseServiceKey.length > 10,
        timestamp: new Date().toISOString(),
        environment: process.env.NODE_ENV || 'unknown'
      },
      suggestions: [
        "Check environment variables (.env.local file)",
        "Verify the Supabase project is running",
        "Check network connectivity to Supabase",
        "Ensure your service role key has not expired or been revoked"
      ]
    };
  }
}

/**
 * Get database schema details - direct SQL approach
 * This works better with RLS disabled
 * @returns Array of tables with their columns
 */
export async function getDatabaseSchema() {
  try {
    // Direct SQL query to get schema details
    const query = `
      SELECT 
        t.table_name, 
        c.column_name, 
        c.data_type, 
        c.is_nullable,
        c.column_default
      FROM 
        information_schema.tables t
      JOIN 
        information_schema.columns c 
      ON 
        t.table_name = c.table_name
      WHERE 
        t.table_schema = 'public'
      ORDER BY 
        t.table_name, 
        c.ordinal_position
    `;
    
    // Execute the query directly
    const result = await executeDirectQuery(query);
    
    return Array.isArray(result) ? result : [];
  } catch (error) {
    console.error('Error getting database schema:', error);
    return [];
  }
}

/**
 * Execute a direct SQL query without using RPC (since RLS is disabled)
 * Uses a simple approach that works well for debugging
 * @param query SQL query string
 * @returns Query results
 */
export async function executeDirectQuery(query: string) {
  const queryStart = Date.now();
  
  try {
    // Remove any trailing semicolons that might cause issues
    const cleanQuery = query.trim().replace(/;+$/, '');
    
    // First attempt: Try RPC in dnexforms schema (as a direct function name)
    try {
      // Note: This assumes the schema is included in the search_path or explicitly accessible
      // through a qualified call pattern 'schema.function' which may not work in all Supabase setups
      const { data, error } = await supabaseAdmin.rpc('exec_query', { 
        query_text: `SELECT * FROM dnexforms.exec_query('${cleanQuery.replace(/'/g, "''")}')`
      });
      
      if (!error) {
        return {
          success: true,
          data,
          execution_time: `${Date.now() - queryStart}ms`,
          method: 'rpc_dnexforms_indirect',
          rows: Array.isArray(data) ? data.length : 'unknown'
        };
      }
      
      // Log the error for debugging but continue to other attempts
      console.warn("dnexforms.exec_query indirect call failed:", error?.message || "Unknown error");
    } catch (dnexformsRpcError) {
      console.warn("dnexforms.exec_query indirect call error:", 
        dnexformsRpcError instanceof Error ? dnexformsRpcError.message : "Unknown error");
    }
    
    // Second attempt: Try RPC in public schema
    try {
      const { data, error } = await supabaseAdmin.rpc('exec_query', { 
        query_text: cleanQuery 
      });
      
      if (!error) {
        return {
          success: true,
          data,
          execution_time: `${Date.now() - queryStart}ms`,
          method: 'rpc_direct',
          rows: Array.isArray(data) ? data.length : 'unknown'
        };
      }
      
      // If RPC fails, log the error and continue to other methods
      console.warn("RPC method failed:", error?.message || "Unknown error");
      
      // Log detailed error for troubleshooting
      if (error) {
        // Add more context to error before logging
        const enhancedError = {
          ...error,
          query_type: 'RPC direct',
          query_preview: cleanQuery.substring(0, 100) + (cleanQuery.length > 100 ? '...' : ''),
          timestamp: new Date().toISOString()
        };
        logSafeError("Detailed RPC error", enhancedError);
      }
    } catch (rpcError) {
      console.warn("RPC exec error:", rpcError instanceof Error ? rpcError.message : "Unknown error");
    }
    
    // Third attempt: Direct schema-qualified query using supabase
    if (cleanQuery.toLowerCase().includes('insert into') || 
        cleanQuery.toLowerCase().includes('select')) {
      try {
        // For direct table operations, try to use Supabase's schema-qualified method
        // Extract schema and table from query if possible
        let schema = 'dnexforms';
        let table = 'forms';
        
        const tableMatch = cleanQuery.match(/(?:into|from|update)\s+([a-zA-Z0-9_]+)\.([a-zA-Z0-9_]+)/i);
        if (tableMatch && tableMatch.length >= 3) {
          schema = tableMatch[1];
          table = tableMatch[2];
        }
        
        // Only for SELECT queries
        if (cleanQuery.toLowerCase().trim().startsWith('select')) {
          // Use from() to specify both schema and table together
          const { data, error } = await supabaseAdmin
            .from(`${schema}.${table}`)
            .select('*')
            .limit(100);
            
          if (!error) {
            return {
              success: true,
              data,
              execution_time: `${Date.now() - queryStart}ms`,
              method: 'direct_table_select',
              rows: Array.isArray(data) ? data.length : 'unknown'
            };
          }
        }
      } catch (directError) {
        console.warn("Direct table operation failed:", 
          directError instanceof Error ? directError.message : "Unknown error");
      }
    }
    
    // Fourth attempt: Try a very simple query to check connection
    try {
      const simpleQuery = `SELECT current_timestamp as timestamp, current_database() as database`;
      
      // Try exec_query in public schema
      const { data, error } = await supabaseAdmin.rpc('exec_query', { 
        query_text: simpleQuery 
      });
      
      if (!error && data) {
        // Connection works but original query didn't
        return {
          success: false,
          error: true,
          message: "Connection is working but your query failed",
          connection_test: {
            success: true,
            timestamp: new Date().toISOString(),
            data: data
          },
          suggestions: [
            "Check SQL syntax",
            "Verify table and column names",
            "Ensure you have permissions to access the referenced objects",
            "Try a simpler query or break it down into parts"
          ],
          query_preview: cleanQuery.substring(0, 150) + (cleanQuery.length > 150 ? '...' : '')
        };
      }
    } catch (simpleError) {
      // Even simple query failed - likely a connection issue
      const errorMessage = simpleError instanceof Error ? simpleError.message : "Unknown error";
      console.error("Connection test failed:", errorMessage);
      
      return {
        success: false,
        error: true,
        message: "Database connection error",
        reason: errorMessage,
        timestamp: new Date().toISOString(),
        config: {
          url_configured: !!supabaseUrl && supabaseUrl.length > 10,
          anon_key_configured: !!supabaseAnonKey && supabaseAnonKey.length > 10,
          service_key_configured: !!supabaseServiceKey && supabaseServiceKey.length > 10
        },
        suggestions: [
          "Check environment variables in .env.local",
          "Verify Supabase project is running",
          "Check network connectivity",
          "Ensure the service role key has sufficient permissions"
        ]
      };
    }
    
    // Last resort: Build a structured error response
    return {
      success: false,
      error: true,
      timestamp: new Date().toISOString(),
      message: "Failed to execute SQL query after multiple attempts",
      query_type: cleanQuery.trim().toLowerCase().startsWith("select") ? "SELECT" : 
                 cleanQuery.trim().toLowerCase().startsWith("with") ? "WITH" : "Other",
      query_preview: cleanQuery.substring(0, 100) + (cleanQuery.length > 100 ? '...' : ''),
      attempted_methods: ["rpc_dnexforms_indirect", "rpc_direct", "direct_table_select", "simple_test"],
      suggestions: [
        "Check if RPC functions are enabled in your Supabase project",
        "Create the exec_query function in the public schema",
        "Verify SQL syntax is correct",
        "Try a simpler query"
      ]
    };
  } catch (error: any) {
    // Capture as much useful error detail as possible
    const errorDetail = {
      message: error.message || "Unknown error",
      name: error.name,
      code: error.code,
      timestamp: new Date().toISOString(),
      query_length: query.length,
      query_preview: query.substring(0, 50) + (query.length > 50 ? '...' : '')
    };
    
    console.error('Error executing direct query:', errorDetail);
    
    return {
      success: false,
      error: true,
      message: `Query execution failed: ${error.message || "Unknown error"}`,
      details: errorDetail,
      execution_time: `${Date.now() - queryStart}ms`,
      suggestions: [
        "Check your Supabase configuration",
        "Verify SQL syntax",
        "Ensure the database is accessible",
        "Look for syntax errors in your query"
      ]
    };
  }
}

/**
 * Check table constraints and foreign keys
 * @returns Constraints and potential issues
 */
export async function checkTableConstraints() {
  try {
    const query = `
      SELECT
        tc.table_schema, 
        tc.table_name, 
        tc.constraint_name, 
        tc.constraint_type,
        kcu.column_name,
        ccu.table_schema AS foreign_table_schema,
        ccu.table_name AS foreign_table_name,
        ccu.column_name AS foreign_column_name
      FROM 
        information_schema.table_constraints AS tc 
        JOIN information_schema.key_column_usage AS kcu
          ON tc.constraint_name = kcu.constraint_name
          AND tc.table_schema = kcu.table_schema
        LEFT JOIN information_schema.constraint_column_usage AS ccu
          ON ccu.constraint_name = tc.constraint_name
      WHERE tc.table_schema = 'dnexforms'
      ORDER BY tc.table_name, tc.constraint_name
    `;
    
    // Execute the query directly
    return await executeDirectQuery(query);
  } catch (error: any) {
    return {
      error: true,
      message: 'Failed to check table constraints',
      details: error.toString()
    };
  }
}

// Database tables in the system
export const DB_TABLES = {
  USERS: 'dnexforms.users',
  FORMS: 'dnexforms.forms',
  SUBMISSIONS: 'dnexforms.submissions',
  SUBMISSION_COMMENTS: 'dnexforms.submission_comments',
  SESSIONS: 'dnexforms.sessions',
  USER_PROFILES: 'dnexforms.user_profiles'
};

/**
 * Safely log database errors with proper fallbacks for missing properties
 * Prevents console errors from incomplete error objects
 */
function logSafeError(errorPrefix: string, error: any) {
  // Create a safe error context that will always have content
  const safeContext = {
    timestamp: new Date().toISOString(),
    context: errorPrefix,
    errorType: error ? (typeof error) : 'undefined'
  };
  
  // If no error object provided, log with context only
  if (!error) {
    console.error(`${errorPrefix}: No error details provided`, safeContext);
    return;
  }
  
  try {
    // Check if error is an empty object
    const isEmpty = typeof error === 'object' && error !== null && Object.keys(error).length === 0;
    
    // Try to extract properties safely
    const errorInfo: Record<string, any> = {
      // Always include our safe context
      ...safeContext,
      // Add extracted error properties with fallbacks
      message: typeof error.message === 'string' ? error.message : 'No message available',
      code: error.code || 'unknown',
      details: error.details || null,
      hint: error.hint || null
    };
    
    // For empty objects, add more diagnostic information
    if (isEmpty) {
      errorInfo.isEmpty = true;
      errorInfo.error_string = JSON.stringify(error);
      errorInfo.error_toString = String(error);
      errorInfo.error_constructor = error.constructor ? error.constructor.name : 'unknown';
      errorInfo.stack = new Error().stack; // Capture current stack
      errorInfo.diagnostic_message = "Empty error object received - check Supabase connection";
    }
    
    // Always log the enhanced error info, never just the raw error
    console.error(`${errorPrefix}:`, errorInfo);
  } catch (loggingError) {
    // Last resort if error processing itself fails
    console.error(`${errorPrefix}: Error logging failed`, {
      original_error: String(error),
      logging_error: String(loggingError),
      context: safeContext
    });
  }
} 