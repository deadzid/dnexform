'use client';

import React, { useState, useEffect } from 'react';
import { CheckCircle, XCircle, AlertTriangle, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface DatabaseStatusProps {
  showFull?: boolean;
}

interface TableStatus {
  exists: boolean;
  columns: { name: string; type: string }[];
  error?: string;
}

interface DBCheckResult {
  connection: { status: boolean; message: string };
  schema: { status: boolean; message: string };
  tables: {
    forms: TableStatus;
    submissions: TableStatus;
    users: TableStatus;
    user_profiles: TableStatus;
    [key: string]: TableStatus;
  };
  timestamp: string;
}

/**
 * Component to display database connection status and table information
 */
export function DatabaseStatus({ showFull = false }: DatabaseStatusProps) {
  const [status, setStatus] = useState<DBCheckResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(showFull);

  const checkDatabase = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const response = await fetch('/api/debug/db-check');
      
      if (!response.ok) {
        throw new Error(`Failed to check database: ${response.status} ${response.statusText}`);
      }
      
      const data = await response.json();
      setStatus(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error checking database');
      console.error('Error checking database:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    checkDatabase();
  }, []);

  if (error) {
    return (
      <div className="p-4 border border-red-300 bg-red-50 rounded-md">
        <div className="flex items-center text-red-800 mb-2">
          <XCircle className="h-5 w-5 mr-2" />
          <span className="font-medium">Database check failed</span>
        </div>
        <p className="text-sm text-red-600 mb-3">{error}</p>
        <Button 
          size="sm" 
          variant="outline" 
          onClick={checkDatabase} 
          disabled={loading}
          className="flex items-center text-xs"
        >
          <RefreshCw className={`h-3 w-3 mr-1 ${loading ? 'animate-spin' : ''}`} />
          {loading ? 'Checking...' : 'Try Again'}
        </Button>
      </div>
    );
  }

  if (!status) {
    return (
      <div className="p-4 border border-gray-200 rounded-md">
        <div className="flex items-center space-x-2">
          <RefreshCw className="h-4 w-4 animate-spin text-gray-500" />
          <span className="text-sm">Checking database connection...</span>
        </div>
      </div>
    );
  }

  // Validate the received data has the expected structure
  if (!status.connection || !status.schema) {
    return (
      <div className="p-4 border border-red-300 bg-red-50 rounded-md">
        <div className="flex items-center text-red-800 mb-2">
          <AlertTriangle className="h-5 w-5 mr-2" />
          <span className="font-medium">Invalid response format</span>
        </div>
        <p className="text-sm text-red-600 mb-3">The server returned incomplete data</p>
        <Button 
          size="sm" 
          variant="outline" 
          onClick={checkDatabase} 
          disabled={loading}
          className="flex items-center text-xs"
        >
          <RefreshCw className={`h-3 w-3 mr-1 ${loading ? 'animate-spin' : ''}`} />
          {loading ? 'Checking...' : 'Try Again'}
        </Button>
      </div>
    );
  }

  const { connection, schema, tables = {} as Record<string, TableStatus> } = status;
  const allTablesExist = tables && Object.values(tables).every((table: TableStatus) => table.exists);
  const overallStatus = connection?.status && schema?.status && allTablesExist;

  return (
    <div className={`p-4 border ${overallStatus ? 'border-green-300 bg-green-50' : 'border-amber-300 bg-amber-50'} rounded-md`}>
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center">
          {overallStatus ? (
            <CheckCircle className="h-5 w-5 mr-2 text-green-600" />
          ) : (
            <AlertTriangle className="h-5 w-5 mr-2 text-amber-600" />
          )}
          <span className={`font-medium ${overallStatus ? 'text-green-800' : 'text-amber-800'}`}>
            Database {overallStatus ? 'Connected' : 'Issue Detected'}
          </span>
        </div>
        <div className="flex items-center space-x-2">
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
            onClick={checkDatabase} 
            disabled={loading}
            className="flex items-center text-xs h-7 px-2"
          >
            <RefreshCw className={`h-3 w-3 mr-1 ${loading ? 'animate-spin' : ''}`} />
            {loading ? 'Checking' : 'Refresh'}
          </Button>
        </div>
      </div>
      
      {expanded && (
        <div className="mt-3 space-y-3 text-sm">
          <div className="grid grid-cols-1 gap-2">
            <div className="flex items-start">
              <div className={`mt-0.5 mr-2 ${connection?.status ? 'text-green-600' : 'text-red-600'}`}>
                {connection?.status ? <CheckCircle className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
              </div>
              <div>
                <div className="font-medium">Connection</div>
                <div className="text-xs text-gray-600">{connection?.message || 'No data'}</div>
              </div>
            </div>
            
            <div className="flex items-start">
              <div className={`mt-0.5 mr-2 ${schema?.status ? 'text-green-600' : 'text-red-600'}`}>
                {schema?.status ? <CheckCircle className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
              </div>
              <div>
                <div className="font-medium">Schema</div>
                <div className="text-xs text-gray-600">{schema?.message || 'No data'}</div>
              </div>
            </div>
            
            <div className="font-medium mt-2">Tables</div>
            {tables && Object.entries(tables).map(([tableName, tableInfo]: [string, TableStatus]) => (
              <div key={tableName} className="flex items-start ml-4">
                <div className={`mt-0.5 mr-2 ${tableInfo?.exists ? 'text-green-600' : 'text-red-600'}`}>
                  {tableInfo?.exists ? <CheckCircle className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
                </div>
                <div>
                  <div className="font-medium">{tableName}</div>
                  {tableInfo?.error && (
                    <div className="text-xs text-red-600">{tableInfo.error}</div>
                  )}
                  {tableInfo?.exists && tableInfo?.columns?.length > 0 && (
                    <div className="text-xs text-gray-600">
                      {tableInfo.columns.length} columns
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
          
          <div className="text-xs text-gray-500 mt-4">
            Last checked: {new Date(status.timestamp).toLocaleString()}
          </div>
        </div>
      )}
    </div>
  );
} 