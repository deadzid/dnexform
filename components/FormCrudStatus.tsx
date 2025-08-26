'use client';

import React, { useState, useEffect } from 'react';
import { CheckCircle, XCircle, AlertTriangle, RefreshCw, Bug } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { getAllForms, getFormById, createForm, updateForm, deleteForm } from '@/lib/formCrudDirect';
import { supabaseAdmin } from '@/lib/database';

interface FormCrudStatusProps {
  showFull?: boolean;
}

interface CrudTestResult {
  create: { status: boolean; message: string; id?: string; error?: any };
  read: { status: boolean; message: string; error?: any };
  update: { status: boolean; message: string; error?: any };
  delete: { status: boolean; message: string; error?: any };
  overall: { status: boolean; message: string };
  timestamp: string;
  schema: string;
  table: string;
  debug?: { message: string; data?: any };
}

// Define schema and table constants
const DB_SCHEMA = 'dnexforms';
const DB_TABLE = 'forms';

/**
 * Component to display form CRUD operation status
 */
export function FormCrudStatus({ showFull = false }: FormCrudStatusProps) {
  const [status, setStatus] = useState<CrudTestResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(showFull);
  const [debugMode, setDebugMode] = useState(false);

  // Direct test of the database connection
  const testDatabaseDirectly = async () => {
    try {
      // Test direct table access instead of using RPC functions
      const { data, error } = await supabaseAdmin
        .from(`${DB_SCHEMA}.${DB_TABLE}`)
        .select('count(*)', { count: 'exact', head: true });
      
      if (error) {
        return {
          success: false,
          message: `Table access failed: ${error.message}`,
          error: error
        };
      }
      
      return {
        success: true,
        message: 'Table exists and is accessible',
        data: { count: data }
      };
    } catch (err) {
      console.error('Error in direct database test:', err);
      return {
        success: false,
        message: 'Failed to directly query database',
        error: err instanceof Error ? err.message : 'Unknown error'
      };
    }
  };

  const testCrudOperations = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const testResult: CrudTestResult = {
        create: { status: false, message: 'Not tested' },
        read: { status: false, message: 'Not tested' },
        update: { status: false, message: 'Not tested' },
        delete: { status: false, message: 'Not tested' },
        overall: { status: false, message: 'Testing in progress' },
        timestamp: new Date().toISOString(),
        schema: DB_SCHEMA,
        table: DB_TABLE
      };

      // First check if the database and table are accessible
      const dbDirectCheck = await testDatabaseDirectly();
      testResult.debug = {
        message: dbDirectCheck.success ? 'Database table check succeeded' : 'Database table check failed',
        data: dbDirectCheck
      };
      
      if (!dbDirectCheck.success) {
        testResult.overall = {
          status: false,
          message: `Database access issues: ${dbDirectCheck.message}`
        };
        setStatus(testResult);
        return;
      }

      // Test CREATE
      const testForm = {
        title: `Test Form ${new Date().toISOString()}`,
        description: 'This is a test form for CRUD operations',
        category: 'Test',
        schema_user: { version: 1, fields: [] },
        schema_non_financial: { version: 1, fields: [] },
        schema_financial: { version: 1, fields: [] },
        schema_document: { version: 1, fields: [] },
        schema_approver: { version: 1, fields: [] }
      };

      const createResult = await createForm(testForm);
      console.log('Create result:', createResult);
      
      if (createResult.success && createResult.data) {
        testResult.create = { 
          status: true, 
          message: 'Successfully created test form', 
          id: createResult.data.id 
        };
        
        // Test READ
        const readResult = await getFormById(createResult.data.id);
        console.log('Read result:', readResult);
        
        testResult.read = { 
          status: readResult.success, 
          message: readResult.success 
            ? 'Successfully read form data' 
            : `Read operation failed: ${typeof readResult.error === 'string' ? readResult.error : 'Unknown error'}`,
          error: readResult.error  
        };
        
        // Test UPDATE
        const updateResult = await updateForm(createResult.data.id, {
          title: `${testForm.title} (Updated)`,
          description: 'This form was updated during CRUD test'
        });
        console.log('Update result:', updateResult);
        
        testResult.update = { 
          status: updateResult.success, 
          message: updateResult.success 
            ? 'Successfully updated form data' 
            : `Update operation failed: ${typeof updateResult.error === 'string' ? updateResult.error : 'Unknown error'}`,
          error: updateResult.error  
        };
        
        // Test DELETE (soft delete)
        const deleteResult = await deleteForm(createResult.data.id);
        console.log('Delete result:', deleteResult);
        
        testResult.delete = { 
          status: deleteResult.success, 
          message: deleteResult.success 
            ? 'Successfully deleted form' 
            : `Delete operation failed: ${typeof deleteResult.error === 'string' ? deleteResult.error : 'Unknown error'}`,
          error: deleteResult.error  
        };
        
        // Calculate overall status
        const allOperationsSuccessful = 
          testResult.create.status && 
          testResult.read.status && 
          testResult.update.status && 
          testResult.delete.status;
          
        testResult.overall = {
          status: allOperationsSuccessful,
          message: allOperationsSuccessful 
            ? 'All CRUD operations completed successfully' 
            : 'One or more CRUD operations failed'
        };
      } else {
        console.log('Create operation failed:', createResult);
        testResult.create = { 
          status: false, 
          message: `Create operation failed: ${typeof createResult.error === 'string' ? createResult.error : 'Unknown error'}`,
          error: createResult.error
        };
        testResult.overall = {
          status: false,
          message: 'CRUD test failed at creation step'
        };
      }
      
      setStatus(testResult);
    } catch (err) {
      console.error('Error testing CRUD operations:', err);
      setError(err instanceof Error ? err.message : 'Unknown error testing CRUD operations');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    testCrudOperations();
  }, []);

  if (error) {
    return (
      <div className="p-4 border border-red-300 bg-red-50 rounded-md">
        <div className="flex items-center text-red-800 mb-2">
          <XCircle className="h-5 w-5 mr-2" />
          <span className="font-medium">CRUD test failed</span>
        </div>
        <p className="text-sm text-red-600 mb-3">{error}</p>
        <div className="text-xs text-gray-600 mb-2">
          Testing table: <span className="font-medium">{DB_SCHEMA}.{DB_TABLE}</span>
        </div>
        <Button 
          size="sm" 
          variant="outline" 
          onClick={testCrudOperations} 
          disabled={loading}
          className="flex items-center text-xs"
        >
          <RefreshCw className={`h-3 w-3 mr-1 ${loading ? 'animate-spin' : ''}`} />
          {loading ? 'Testing...' : 'Try Again'}
        </Button>
      </div>
    );
  }

  if (!status) {
    return (
      <div className="p-4 border border-gray-200 rounded-md">
        <div className="flex items-center space-x-2">
          <RefreshCw className="h-4 w-4 animate-spin text-gray-500" />
          <span className="text-sm">Testing CRUD operations on {DB_SCHEMA}.{DB_TABLE}...</span>
        </div>
      </div>
    );
  }

  const { overall, create, read, update, delete: deleteOp, schema, table, debug } = status;

  return (
    <div className={`p-4 border ${overall.status ? 'border-green-300 bg-green-50' : 'border-amber-300 bg-amber-50'} rounded-md`}>
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center">
          {overall.status ? (
            <CheckCircle className="h-5 w-5 mr-2 text-green-600" />
          ) : (
            <AlertTriangle className="h-5 w-5 mr-2 text-amber-600" />
          )}
          <span className={`font-medium ${overall.status ? 'text-green-800' : 'text-amber-800'}`}>
            Form CRUD {overall.status ? 'Working' : 'Issue Detected'}
          </span>
        </div>
        <div className="flex items-center space-x-2">
          <Button 
            size="sm" 
            variant="ghost" 
            onClick={() => setDebugMode(!debugMode)}
            className="text-xs h-7 px-2"
          >
            <Bug className="h-3 w-3 mr-1" />
            {debugMode ? 'Hide Debug' : 'Debug'}
          </Button>
          <Button 
            size="sm" 
            variant="ghost" 
            onClick={() => setExpanded(!expanded)}
            className="text-xs h-7 px-2"
          >
            {expanded ? 'Hide Details' : 'Show Details'}
          </Button>
          <Button 
            size="sm" 
            variant="ghost" 
            onClick={testCrudOperations} 
            disabled={loading}
            className="flex items-center text-xs h-7 px-2"
          >
            <RefreshCw className={`h-3 w-3 mr-1 ${loading ? 'animate-spin' : ''}`} />
            {loading ? 'Testing' : 'Refresh'}
          </Button>
        </div>
      </div>
      
      <div className="text-xs text-gray-600 mb-2">
        Testing table: <span className="font-medium">{schema}.{table}</span>
      </div>
      
      {debugMode && debug && (
        <div className="mt-2 mb-4 p-3 bg-gray-100 rounded-md text-xs">
          <div className="font-medium mb-1">Debug Information:</div>
          <div>{debug.message}</div>
          {debug.data && (
            <pre className="mt-2 overflow-auto max-h-24 text-xs">
              {JSON.stringify(debug.data, null, 2)}
            </pre>
          )}
        </div>
      )}
      
      {expanded && (
        <div className="mt-3 space-y-3 text-sm">
          <div className="grid grid-cols-1 gap-2">
            <div className="flex items-start">
              <div className={`mt-0.5 mr-2 ${create.status ? 'text-green-600' : 'text-red-600'}`}>
                {create.status ? <CheckCircle className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
              </div>
              <div>
                <div className="font-medium">Create</div>
                <div className="text-xs text-gray-600">{create.message}</div>
                {create.id && <div className="text-xs text-gray-500">ID: {create.id}</div>}
                {debugMode && create.error && (
                  <pre className="mt-1 text-xs text-red-600 overflow-auto max-h-20">
                    Error: {JSON.stringify(create.error, null, 2)}
                  </pre>
                )}
              </div>
            </div>
            
            <div className="flex items-start">
              <div className={`mt-0.5 mr-2 ${read.status ? 'text-green-600' : 'text-red-600'}`}>
                {read.status ? <CheckCircle className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
              </div>
              <div>
                <div className="font-medium">Read</div>
                <div className="text-xs text-gray-600">{read.message}</div>
                {debugMode && read.error && (
                  <pre className="mt-1 text-xs text-red-600 overflow-auto max-h-20">
                    Error: {JSON.stringify(read.error, null, 2)}
                  </pre>
                )}
              </div>
            </div>
            
            <div className="flex items-start">
              <div className={`mt-0.5 mr-2 ${update.status ? 'text-green-600' : 'text-red-600'}`}>
                {update.status ? <CheckCircle className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
              </div>
              <div>
                <div className="font-medium">Update</div>
                <div className="text-xs text-gray-600">{update.message}</div>
                {debugMode && update.error && (
                  <pre className="mt-1 text-xs text-red-600 overflow-auto max-h-20">
                    Error: {JSON.stringify(update.error, null, 2)}
                  </pre>
                )}
              </div>
            </div>
            
            <div className="flex items-start">
              <div className={`mt-0.5 mr-2 ${deleteOp.status ? 'text-green-600' : 'text-red-600'}`}>
                {deleteOp.status ? <CheckCircle className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
              </div>
              <div>
                <div className="font-medium">Delete</div>
                <div className="text-xs text-gray-600">{deleteOp.message}</div>
                {debugMode && deleteOp.error && (
                  <pre className="mt-1 text-xs text-red-600 overflow-auto max-h-20">
                    Error: {JSON.stringify(deleteOp.error, null, 2)}
                  </pre>
                )}
              </div>
            </div>
          </div>
          
          <div className="text-xs text-gray-500 mt-4">
            Last tested: {new Date(status.timestamp).toLocaleString()}
          </div>
        </div>
      )}
    </div>
  );
} 