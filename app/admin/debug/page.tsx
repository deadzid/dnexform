'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Database, KeyRound, AlertTriangle, CheckCircle, XCircle, RotateCw, ArrowRight, Wrench, CheckSquare, HelpCircle, ShieldAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DatabaseStatus } from '@/components/DatabaseStatus';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { 
  checkDatabaseConnection, 
  getDatabaseSchema, 
  checkTableConstraints,
  executeDirectQuery,
  DB_TABLES 
} from '@/lib/database';
import Link from 'next/link';

/**
 * Debug page for database and connection troubleshooting
 */
export default function DebugPage() {
  const router = useRouter();
  const [showEnvInfo, setShowEnvInfo] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<any>(null);
  const [schema, setSchema] = useState<any[]>([]);
  const [constraints, setConstraints] = useState<any[]>([]);
  const [customQuery, setCustomQuery] = useState('SELECT current_timestamp, current_user, current_database()');
  const [queryResults, setQueryResults] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('connection');
  
  // Run connection check on load
  useEffect(() => {
    checkConnection();
  }, []);

  // Check database connection
  const checkConnection = async () => {
    setIsLoading(true);
    try {
      const status = await checkDatabaseConnection();
      setConnectionStatus(status);
    } catch (error) {
      console.error('Connection check failed:', error);
      setConnectionStatus({
        status: 'error',
        message: 'Connection check failed',
        details: error
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Get database schema
  const fetchSchema = async () => {
    setIsLoading(true);
    try {
      const schemaData = await getDatabaseSchema();
      setSchema(Array.isArray(schemaData) ? schemaData : []);
    } catch (error) {
      console.error('Failed to fetch schema:', error);
      setSchema([]);
    } finally {
      setIsLoading(false);
    }
  };

  // Get table constraints
  const fetchConstraints = async () => {
    setIsLoading(true);
    try {
      const constraintData = await checkTableConstraints();
      setConstraints(Array.isArray(constraintData) ? constraintData : []);
    } catch (error) {
      console.error('Failed to fetch constraints:', error);
      setConstraints([]);
    } finally {
      setIsLoading(false);
    }
  };

  // Run custom query
  const runCustomQuery = async () => {
    if (!customQuery.trim()) return;
    
    setIsLoading(true);
    try {
      const results = await executeDirectQuery(customQuery);
      setQueryResults(results);
    } catch (error) {
      console.error('Query execution failed:', error);
      setQueryResults({
        error: true,
        message: 'Query execution failed',
        details: error
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Load data when tab changes
  const handleTabChange = (value: string) => {
    setActiveTab(value);
    
    if (value === 'connection' && !connectionStatus) {
      checkConnection();
    } else if (value === 'schema' && (!schema || schema.length === 0)) {
      fetchSchema();
    } else if (value === 'constraints' && (!constraints || constraints.length === 0)) {
      fetchConstraints();
    }
  };

  return (
    <div className="container mx-auto py-6">
      <div className="flex justify-between items-center mb-6">
        <div className="flex items-center">
          <Button
            variant="ghost"
            size="sm"
            className="mr-2"
            onClick={() => router.back()}
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </Button>
          <div>
            <h1 className="text-2xl font-bold">System Diagnostics</h1>
            <p className="text-muted-foreground">
              Troubleshoot database connections and system configuration
            </p>
          </div>
        </div>
      </div>
      
      <div className="grid gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Database className="h-5 w-5 mr-2" />
              Database Connection Status
            </CardTitle>
            <CardDescription>
              Check the status of the database connection and tables
            </CardDescription>
          </CardHeader>
          <CardContent>
            <DatabaseStatus showFull={true} />
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <KeyRound className="h-5 w-5 mr-2" />
              Environment Configuration
            </CardTitle>
            <CardDescription>
              Check the environment configuration (without exposing sensitive values)
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="env">
              <TabsList>
                <TabsTrigger value="env">Environment Variables</TabsTrigger>
                <TabsTrigger value="runtime">Runtime Info</TabsTrigger>
              </TabsList>
              
              <TabsContent value="env" className="mt-4">
                <div className="p-4 border rounded-md bg-slate-50">
                  <h3 className="text-sm font-medium mb-2">Environment Variables Check</h3>
                  <div className="space-y-2">
                    <div className="flex justify-between items-center p-2 bg-white rounded border">
                      <span className="font-mono text-sm">NEXT_PUBLIC_SUPABASE_URL</span>
                      <span className={`text-xs px-2 py-1 rounded ${process.env.NEXT_PUBLIC_SUPABASE_URL ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                        {process.env.NEXT_PUBLIC_SUPABASE_URL ? 'Configured' : 'Missing'}
                      </span>
                    </div>
                    <div className="flex justify-between items-center p-2 bg-white rounded border">
                      <span className="font-mono text-sm">NEXT_PUBLIC_SUPABASE_ANON_KEY</span>
                      <span className={`text-xs px-2 py-1 rounded ${process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                        {process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ? 'Configured' : 'Missing'}
                      </span>
                    </div>
                    <div className="flex justify-between items-center p-2 bg-white rounded border">
                      <span className="font-mono text-sm">SUPABASE_SERVICE_ROLE_KEY</span>
                      <span className={`text-xs px-2 py-1 rounded ${process.env.SUPABASE_SERVICE_ROLE_KEY ? 'bg-green-100 text-green-800' : 'bg-amber-100 text-amber-800'}`}>
                        {process.env.SUPABASE_SERVICE_ROLE_KEY ? 'Configured (Server-only)' : 'Missing or Server-only'}
                      </span>
                    </div>
                  </div>
                  
                  <div className="mt-6">
                    <div className="flex items-center text-amber-800 mb-2">
                      <AlertTriangle className="h-4 w-4 mr-2 text-amber-600" />
                      <span className="text-sm font-medium">Important Note</span>
                    </div>
                    <p className="text-xs text-gray-600 leading-5">
                      For security reasons, we can only check if environment variables are set, not their values.
                      Server-side variables like SUPABASE_SERVICE_ROLE_KEY may show as "Missing" even when they're configured correctly.
                    </p>
                  </div>
                </div>
              </TabsContent>
              
              <TabsContent value="runtime" className="mt-4">
                <div className="p-4 border rounded-md bg-slate-50">
                  <h3 className="text-sm font-medium mb-2">Runtime Information</h3>
                  <pre className="p-3 bg-gray-900 text-gray-100 rounded text-xs overflow-auto">
                    {JSON.stringify({
                      nodeEnv: process.env.NODE_ENV,
                      nextConfig: {
                        basePath: process.env.NEXT_PUBLIC_BASE_PATH || '/',
                        devIndicators: true
                      },
                      timestamp: new Date().toISOString()
                    }, null, 2)}
                  </pre>
                </div>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Database className="h-5 w-5 mr-2" />
              Database Table Tests
            </CardTitle>
            <CardDescription>
              Run CRUD operation tests on the forms table
            </CardDescription>
          </CardHeader>
          <CardContent>
            <TableTestSection />
          </CardContent>
          <CardFooter>
            <Link href="/admin/debug/database-crud" className="w-full">
              <Button className="w-full">
                Advanced CRUD Debugger
              </Button>
            </Link>
          </CardFooter>
        </Card>
        
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <ShieldAlert className="h-5 w-5 mr-2" />
              Schema Permissions Analysis
            </CardTitle>
            <CardDescription>
              Advanced diagnostics for schema and permission issues
            </CardDescription>
          </CardHeader>
          <CardContent>
            <SchemaCheckSection />
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Database className="h-5 w-5 mr-2" />
              Database Tools
            </CardTitle>
            <CardDescription>
              Additional database diagnostic and administration tools
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 border rounded-md bg-slate-50 hover:bg-slate-100 transition-colors">
                <Link href="/admin/debug/db-executor" className="flex flex-col h-full">
                  <div className="flex items-center mb-2">
                    <Database className="h-5 w-5 mr-2 text-primary" />
                    <h3 className="font-medium">SQL Query Executor</h3>
                  </div>
                  <p className="text-sm text-gray-600 flex-grow">
                    Execute direct SQL queries against the database for debugging purposes
                  </p>
                  <div className="mt-4 flex justify-end">
                    <Button variant="outline" size="sm">Open Executor</Button>
                  </div>
                </Link>
              </div>
              
              <div className="p-4 border rounded-md bg-slate-50 hover:bg-slate-100 transition-colors">
                <Link href="/admin/database" className="flex flex-col h-full">
                  <div className="flex items-center mb-2">
                    <Database className="h-5 w-5 mr-2 text-primary" />
                    <h3 className="font-medium">Database Dashboard</h3>
                  </div>
                  <p className="text-sm text-gray-600 flex-grow">
                    View database tables and record counts in a structured dashboard
                  </p>
                  <div className="mt-4 flex justify-end">
                    <Button variant="outline" size="sm">Open Dashboard</Button>
                  </div>
                </Link>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <div className="p-4 border rounded-md bg-slate-50">
          <h3 className="font-medium mb-2">Troubleshooting Steps</h3>
          <ol className="list-decimal pl-5 space-y-3 text-sm">
            <li>
              <strong>Check database connection</strong>
              <p className="text-gray-600 mt-1">Ensure your Supabase instance is running and accessible.</p>
            </li>
            <li>
              <strong>Verify schema exists</strong>
              <p className="text-gray-600 mt-1">Run the <code className="bg-gray-200 px-1 rounded">create_forms_tables.sql</code> script to create the dnexforms schema and tables.</p>
            </li>
            <li>
              <strong>Check environment variables</strong>
              <p className="text-gray-600 mt-1">Make sure all required environment variables are set in .env.local.</p>
            </li>
            <li>
              <strong>Review database permissions</strong>
              <p className="text-gray-600 mt-1">Ensure the service role has permissions to create and modify tables in the dnexforms schema.</p>
            </li>
          </ol>
        </div>
      </div>

      <Tabs 
        defaultValue="connection" 
        className="w-full mt-6"
        onValueChange={handleTabChange}
        value={activeTab}
      >
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="connection">Connection</TabsTrigger>
          <TabsTrigger value="schema">Schema</TabsTrigger>
          <TabsTrigger value="constraints">Constraints</TabsTrigger>
          <TabsTrigger value="query">Custom Query</TabsTrigger>
        </TabsList>
      
        {/* Connection Status Tab */}
        <TabsContent value="connection" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Database Connection Status</CardTitle>
              <CardDescription>
                Check if the application can connect to the database
              </CardDescription>
            </CardHeader>
            <CardContent>
              {connectionStatus ? (
                <div className="space-y-4">
                  <div className={`p-4 rounded-md ${
                    connectionStatus.status === 'connected' 
                      ? 'bg-green-50 text-green-800 dark:bg-green-900/20 dark:text-green-400' 
                      : 'bg-red-50 text-red-800 dark:bg-red-900/20 dark:text-red-400'
                  }`}>
                    <p className="font-medium">{connectionStatus.message}</p>
                    {connectionStatus.responseTime && (
                      <p className="text-sm mt-2">Response time: {connectionStatus.responseTime}</p>
                    )}
                    {connectionStatus.activeConnections !== undefined && (
                      <p className="text-sm">Active connections: {connectionStatus.activeConnections}</p>
                    )}
                  </div>
                  
                  {connectionStatus.status === 'error' && connectionStatus.details && (
                    <div className="mt-4 p-4 rounded-md bg-gray-50 dark:bg-gray-800/50">
                      <h4 className="text-sm font-medium mb-2">Error Details:</h4>
                      <pre className="text-xs overflow-auto p-2 bg-gray-100 dark:bg-gray-900 rounded">
                        {JSON.stringify(connectionStatus.details, null, 2)}
                      </pre>
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex justify-center items-center h-40">
                  <p>{isLoading ? 'Checking connection...' : 'Click Refresh to check connection'}</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
        
        {/* Schema Tab */}
        <TabsContent value="schema" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Database Schema</CardTitle>
              <CardDescription>
                View table and column definitions
              </CardDescription>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="flex justify-center items-center h-40">
                  <p>Loading schema information...</p>
                </div>
              ) : schema && schema.length > 0 ? (
                <div className="overflow-x-auto">
                  <Table>
                    <TableCaption>Database tables and columns</TableCaption>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-[180px]">Table</TableHead>
                        <TableHead>Column</TableHead>
                        <TableHead>Type</TableHead>
                        <TableHead>Nullable</TableHead>
                        <TableHead>Default</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {schema.map((row, index) => (
                        <TableRow key={`${row.table_name}-${row.column_name}-${index}`}>
                          <TableCell className="font-medium">{row.table_name}</TableCell>
                          <TableCell>{row.column_name}</TableCell>
                          <TableCell>{row.data_type}</TableCell>
                          <TableCell>{row.is_nullable === 'YES' ? 'Yes' : 'No'}</TableCell>
                          <TableCell>{row.column_default || '-'}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              ) : (
                <div className="p-4 rounded-md bg-yellow-50 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400">
                  <p>No schema information available. Click Refresh to load data.</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
        
        {/* Constraints Tab */}
        <TabsContent value="constraints" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Table Constraints</CardTitle>
              <CardDescription>
                View foreign keys and other constraints
              </CardDescription>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="flex justify-center items-center h-40">
                  <p>Loading constraint information...</p>
                </div>
              ) : constraints && constraints.length > 0 ? (
                <div className="overflow-x-auto">
                  <Table>
                    <TableCaption>Database constraints and foreign keys</TableCaption>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Table</TableHead>
                        <TableHead>Constraint</TableHead>
                        <TableHead>Type</TableHead>
                        <TableHead>Column</TableHead>
                        <TableHead>References</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {constraints.map((row, index) => (
                        <TableRow key={`${row.table_name}-${row.constraint_name}-${index}`}>
                          <TableCell className="font-medium">{row.table_name}</TableCell>
                          <TableCell>{row.constraint_name}</TableCell>
                          <TableCell>{row.constraint_type}</TableCell>
                          <TableCell>{row.column_name}</TableCell>
                          <TableCell>
                            {row.foreign_table_name 
                              ? `${row.foreign_table_name}.${row.foreign_column_name}` 
                              : '-'}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              ) : (
                <div className="p-4 rounded-md bg-yellow-50 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400">
                  <p>No constraint information available. Click Refresh to load data.</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
        
        {/* Custom Query Tab */}
        <TabsContent value="query" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Custom SQL Query</CardTitle>
              <CardDescription>
                Execute custom SQL queries for debugging (read-only)
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <Textarea
                  placeholder="Enter SQL query..."
                  value={customQuery}
                  onChange={(e) => setCustomQuery(e.target.value)}
                  className="min-h-[100px] font-mono"
                />
                
                <Button 
                  onClick={runCustomQuery}
                  disabled={isLoading || !customQuery.trim()}
                >
                  {isLoading ? 'Executing...' : 'Execute Query'}
                </Button>
                
                {queryResults && (
                  <div className="mt-4">
                    <h4 className="font-medium mb-2">Results:</h4>
                    <div className="bg-gray-50 dark:bg-gray-800/50 rounded-md p-4 overflow-auto max-h-[400px]">
                      {queryResults.error ? (
                        <div className="text-red-500">
                          <p className="font-semibold">{queryResults.message}</p>
                          {queryResults.details && (
                            <pre className="text-xs mt-2 p-2 bg-red-50 dark:bg-red-900/10 rounded">
                              {typeof queryResults.details === 'string' 
                                ? queryResults.details 
                                : JSON.stringify(queryResults.details, null, 2)}
                            </pre>
                          )}
                        </div>
                      ) : (
                        <pre className="text-xs">
                          {JSON.stringify(queryResults, null, 2)}
                        </pre>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

interface TableTestResult {
  success: boolean;
  message: string;
  elapsed: number;
}

interface TableTestResults {
  tests: {
    connection: TableTestResult;
    read: TableTestResult;
    write: TableTestResult;
    delete: TableTestResult;
  };
  details: any;
  timestamp: string;
}

function TableTestSection() {
  const [results, setResults] = useState<TableTestResults | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const runTests = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const response = await fetch('/api/debug/table-test');
      
      if (!response.ok) {
        throw new Error(`Failed to run tests: ${response.status} ${response.statusText}`);
      }
      
      const data = await response.json();
      setResults(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error running tests');
      console.error('Error running table tests:', err);
    } finally {
      setLoading(false);
    }
  };
  
  // Run tests automatically if action=run-tests is in the URL
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('action') === 'run-tests') {
        runTests();
        // Remove the parameter from the URL
        const newUrl = window.location.pathname;
        window.history.replaceState({}, '', newUrl);
      }
    }
  }, []);
  
  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <div>
          <h3 className="text-sm font-medium">Table CRUD Tests</h3>
          <p className="text-xs text-muted-foreground">
            Tests Create, Read, Update, Delete operations
          </p>
        </div>
        <Button 
          variant="outline" 
          size="sm" 
          onClick={runTests} 
          disabled={loading}
          className="flex items-center gap-1"
        >
          <RotateCw className={`h-3 w-3 ${loading ? 'animate-spin' : ''}`} />
          {loading ? 'Running...' : 'Run Tests'}
        </Button>
      </div>
      
      {error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-md mb-4">
          <p className="text-sm text-red-700">{error}</p>
        </div>
      )}
      
      {!results && !loading && !error && (
        <div className="p-6 text-center border border-dashed rounded-md">
          <p className="text-sm text-muted-foreground">Click "Run Tests" to begin</p>
        </div>
      )}
      
      {results && (
        <div className="space-y-3">
          {Object.entries(results.tests).map(([testName, result]) => (
            <div 
              key={testName} 
              className={`p-3 rounded-md border ${
                result.success ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'
              }`}
            >
              <div className="flex justify-between items-center">
                <div className="flex items-center">
                  {result.success ? (
                    <CheckCircle className="h-4 w-4 text-green-600 mr-2" />
                  ) : (
                    <XCircle className="h-4 w-4 text-red-600 mr-2" />
                  )}
                  <span className="font-medium text-sm capitalize">{testName}</span>
                </div>
                <span className="text-xs text-gray-500">{result.elapsed}ms</span>
              </div>
              <p className="text-xs mt-1 ml-6">{result.message}</p>
            </div>
          ))}
          
          <div className="text-xs text-right text-gray-500 mt-2">
            Last run: {new Date(results.timestamp).toLocaleString()}
          </div>
        </div>
      )}
    </div>
  );
}

interface SchemaCheckResult {
  connection: { status: boolean; message: string };
  schema_exists: { status: boolean; message: string };
  permission_check: {
    canList: boolean;
    canCreate: boolean;
    canSelect: boolean;
    canInsert: boolean;
    canUpdate: boolean;
    canDelete: boolean;
  };
  diagnostics: string[];
  solutions: string[];
  timestamp: string;
}

function SchemaCheckSection() {
  const [results, setResults] = useState<SchemaCheckResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const runCheck = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const response = await fetch('/api/debug/check-schema');
      
      if (!response.ok) {
        throw new Error(`Failed to check schema: ${response.status} ${response.statusText}`);
      }
      
      const data = await response.json();
      setResults(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error checking schema');
      console.error('Error checking schema:', err);
    } finally {
      setLoading(false);
    }
  };
  
  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <div>
          <h3 className="text-sm font-medium">Schema Analysis</h3>
          <p className="text-xs text-muted-foreground">
            Diagnose schema-related permission issues
          </p>
        </div>
        <Button 
          variant="outline" 
          size="sm" 
          onClick={runCheck} 
          disabled={loading}
          className="flex items-center gap-1"
        >
          <Wrench className={`h-3 w-3 ${loading ? 'animate-spin' : ''}`} />
          {loading ? 'Analyzing...' : 'Analyze Permissions'}
        </Button>
      </div>
      
      {error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-md mb-4">
          <p className="text-sm text-red-700">{error}</p>
        </div>
      )}
      
      {!results && !loading && !error && (
        <div className="p-6 text-center border border-dashed rounded-md">
          <p className="text-sm text-muted-foreground">Click "Analyze Permissions" to begin</p>
        </div>
      )}
      
      {results && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-2">
            <div className={`p-3 rounded-md border ${
              results.connection.status ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'
            }`}>
              <div className="flex items-center">
                {results.connection.status ? (
                  <CheckCircle className="h-4 w-4 text-green-600 mr-2" />
                ) : (
                  <XCircle className="h-4 w-4 text-red-600 mr-2" />
                )}
                <span className="font-medium text-sm">Connection</span>
              </div>
              <p className="text-xs mt-1 ml-6">{results.connection.message}</p>
            </div>
            
            <div className={`p-3 rounded-md border ${
              results.schema_exists.status ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'
            }`}>
              <div className="flex items-center">
                {results.schema_exists.status ? (
                  <CheckCircle className="h-4 w-4 text-green-600 mr-2" />
                ) : (
                  <XCircle className="h-4 w-4 text-red-600 mr-2" />
                )}
                <span className="font-medium text-sm">Schema</span>
              </div>
              <p className="text-xs mt-1 ml-6">{results.schema_exists.message}</p>
            </div>
          </div>
          
          {results.permission_check && (
            <div className="mt-4">
              <h4 className="text-sm font-medium mb-2">Permission Check</h4>
              <div className="grid grid-cols-3 gap-2">
                {Object.entries(results.permission_check)
                  .filter(([key]) => key !== 'details')
                  .map(([permission, hasPermission]) => (
                    <div 
                      key={permission}
                      className={`p-2 rounded-md border ${
                        hasPermission ? 'bg-green-50 border-green-200' : 'bg-amber-50 border-amber-200'
                      }`}
                    >
                      <div className="flex items-center">
                        {hasPermission ? (
                          <CheckCircle className="h-3 w-3 text-green-600 mr-1" />
                        ) : (
                          <AlertTriangle className="h-3 w-3 text-amber-600 mr-1" />
                        )}
                        <span className="text-xs font-medium capitalize">{permission.replace('can', '')}</span>
                      </div>
                    </div>
                  ))
                }
              </div>
            </div>
          )}
          
          {results.diagnostics && results.diagnostics.length > 0 && (
            <div className="mt-4 p-4 bg-amber-50 border border-amber-200 rounded-md">
              <h4 className="flex items-center text-sm font-medium text-amber-800 mb-2">
                <HelpCircle className="h-4 w-4 mr-1" />
                Diagnostics
              </h4>
              <ul className="space-y-1">
                {results.diagnostics.map((diagnostic, index) => (
                  <li key={index} className="text-xs text-amber-700 flex">
                    <ArrowRight className="h-3 w-3 mr-1 mt-0.5 flex-shrink-0" />
                    <span>{diagnostic}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          
          {results.solutions && results.solutions.length > 0 && (
            <div className="mt-2 p-4 bg-blue-50 border border-blue-200 rounded-md">
              <h4 className="flex items-center text-sm font-medium text-blue-800 mb-2">
                <Wrench className="h-4 w-4 mr-1" />
                Recommended Solutions
              </h4>
              <ul className="space-y-1">
                {results.solutions.map((solution, index) => (
                  <li key={index} className="text-xs text-blue-700 flex">
                    <CheckSquare className="h-3 w-3 mr-1 mt-0.5 flex-shrink-0" />
                    <span>{solution}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          
          <div className="text-xs text-right text-gray-500 mt-2">
            Last run: {new Date(results.timestamp).toLocaleString()}
          </div>
        </div>
      )}
    </div>
  );
} 