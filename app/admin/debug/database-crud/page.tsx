'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { v4 as uuidv4 } from 'uuid';

// Define the tables we'll test CRUD operations on
const TABLES = [
  'forms',
  'users',
  'user_profiles',
  'submissions',
  'submission_comments',
  'sessions'
];

interface TableSchema {
  table_name: string;
  columns: Array<{
    column_name: string;
    data_type: string;
    is_nullable: string;
  }>;
}

export default function DatabaseCrudDebug() {
  const [selectedTable, setSelectedTable] = useState<string>('forms');
  const [operation, setOperation] = useState<string>('read');
  const [id, setId] = useState<string>('');
  const [jsonData, setJsonData] = useState<string>('{}');
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [tableSchemas, setTableSchemas] = useState<TableSchema[]>([]);
  const [loadingSchemas, setLoadingSchemas] = useState<boolean>(true);

  // Fetch table schemas on component mount
  useEffect(() => {
    fetchTableSchemas();
  }, []);

  // Fetch table schemas to provide guidance
  const fetchTableSchemas = async () => {
    try {
      setLoadingSchemas(true);
      const response = await fetch('/api/debug/check-schema');
      const data = await response.json();
      
      if (data.success && data.data) {
        setTableSchemas(data.data);
      } else {
        console.error('Failed to load table schemas:', data.message);
      }
    } catch (error) {
      console.error('Error fetching table schemas:', error);
    } finally {
      setLoadingSchemas(false);
    }
  };

  // Get column info for the selected table
  const getTableColumns = () => {
    const tableSchema = tableSchemas.find(schema => schema.table_name === selectedTable);
    return tableSchema?.columns || [];
  };

  // Generate a template JSON object for the selected table
  const generateJsonTemplate = () => {
    const columns = getTableColumns();
    const template: any = {};
    
    columns.forEach(column => {
      // Skip id and timestamp columns that are auto-generated
      if (['id', 'created_at', 'updated_at'].includes(column.column_name)) {
        return;
      }
      
      // Provide default values based on data type
      switch (column.data_type) {
        case 'uuid':
          template[column.column_name] = uuidv4();
          break;
        case 'text':
        case 'character varying':
          template[column.column_name] = `Test ${column.column_name}`;
          break;
        case 'jsonb':
        case 'json':
          template[column.column_name] = {};
          break;
        case 'integer':
        case 'numeric':
          template[column.column_name] = 0;
          break;
        case 'boolean':
          template[column.column_name] = false;
          break;
        case 'timestamp with time zone':
          template[column.column_name] = new Date().toISOString();
          break;
        default:
          template[column.column_name] = null;
      }
    });
    
    setJsonData(JSON.stringify(template, null, 2));
  };

  // Handle CRUD operation execution
  const executeCrudOperation = async () => {
    setError(null);
    setResult(null);
    setLoading(true);
    
    try {
      let endpoint = `/api/debug/crud-test`;
      let parsedData;
      
      try {
        parsedData = JSON.parse(jsonData);
      } catch (err) {
        setError('Invalid JSON data');
        setLoading(false);
        return;
      }
      
      // If an ID is required but not provided, show an error
      if (['read', 'update', 'delete', 'check-status'].includes(operation) && !id) {
        setError('ID is required for this operation');
        setLoading(false);
        return;
      }
      
      // Add ID to data if provided
      if (id) {
        parsedData.id = id;
      }
      
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          operation,
          table: selectedTable,
          data: parsedData
        }),
      });
      
      const data = await response.json();
      setResult(data);
      
      if (!data.success) {
        setError(data.message || 'Operation failed');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unexpected error occurred');
    } finally {
      setLoading(false);
    }
  };

  // Set a default JSON template when table or operation changes
  useEffect(() => {
    if (tableSchemas.length > 0) {
      generateJsonTemplate();
    }
  }, [selectedTable, operation, tableSchemas]);

  return (
    <div className="container mx-auto py-6 space-y-8">
      <div>
        <h1 className="text-3xl font-bold mb-2">Database CRUD Debug</h1>
        <p className="text-gray-600">
          Test CRUD operations on any table in the dnexforms schema. 
          This tool helps diagnose issues with database operations.
        </p>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="md:col-span-1">
          <CardHeader>
            <CardTitle>CRUD Configuration</CardTitle>
            <CardDescription>Configure your database operation</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="table">Table</Label>
              <Select 
                value={selectedTable} 
                onValueChange={setSelectedTable}
              >
                <SelectTrigger id="table">
                  <SelectValue placeholder="Select a table" />
                </SelectTrigger>
                <SelectContent>
                  {TABLES.map(table => (
                    <SelectItem key={table} value={table}>
                      dnexforms.{table}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="operation">Operation</Label>
              <Select 
                value={operation} 
                onValueChange={setOperation}
              >
                <SelectTrigger id="operation">
                  <SelectValue placeholder="Select an operation" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="create">Create</SelectItem>
                  <SelectItem value="read">Read</SelectItem>
                  <SelectItem value="update">Update</SelectItem>
                  <SelectItem value="delete">Delete</SelectItem>
                  <SelectItem value="check-status">Check Status</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="id">ID (for read/update/delete/status)</Label>
              <Input 
                id="id" 
                value={id} 
                onChange={(e) => setId(e.target.value)}
                placeholder="Enter record ID" 
              />
            </div>
            
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <Label htmlFor="jsonData">JSON Data</Label>
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={generateJsonTemplate}
                >
                  Regenerate Template
                </Button>
              </div>
              <Textarea 
                id="jsonData" 
                value={jsonData} 
                onChange={(e) => setJsonData(e.target.value)}
                placeholder="Enter JSON data" 
                rows={10}
                className="font-mono text-sm"
              />
            </div>
          </CardContent>
          <CardFooter>
            <Button 
              onClick={executeCrudOperation}
              disabled={loading}
              className="w-full"
            >
              {loading ? 'Processing...' : 'Execute Operation'}
            </Button>
          </CardFooter>
        </Card>
        
        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle>Results</CardTitle>
            <CardDescription>Operation results and error messages</CardDescription>
          </CardHeader>
          <CardContent>
            {error && (
              <div className="p-4 mb-4 border border-red-300 bg-red-50 rounded-md text-red-800">
                <strong>Error:</strong> {error}
              </div>
            )}
            
            {result && (
              <div className="space-y-4">
                <div className="flex items-center space-x-2">
                  <Badge className={result.success ? 'bg-green-500' : 'bg-red-500'}>
                    {result.success ? 'Success' : 'Failed'}
                  </Badge>
                  <span className="text-sm text-gray-500">
                    {new Date().toLocaleTimeString()}
                  </span>
                </div>
                
                <div className="border rounded-md">
                  <div className="bg-gray-100 p-2 font-medium border-b">
                    Response Data
                  </div>
                  <pre className="p-4 overflow-auto max-h-[400px] text-sm">
                    {JSON.stringify(result, null, 2)}
                  </pre>
                </div>
              </div>
            )}
            
            {!error && !result && (
              <div className="text-center py-8 text-gray-500">
                {loading ? 'Processing request...' : 'Execute an operation to see results'}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
      
      <Accordion type="single" collapsible className="w-full">
        <AccordionItem value="schema">
          <AccordionTrigger>
            <span className="text-lg font-medium">Table Schema Information</span>
          </AccordionTrigger>
          <AccordionContent>
            {loadingSchemas ? (
              <div className="text-center py-4">Loading schema information...</div>
            ) : (
              <Tabs defaultValue={selectedTable}>
                <TabsList className="mb-4">
                  {TABLES.map(table => (
                    <TabsTrigger key={table} value={table}>
                      {table}
                    </TabsTrigger>
                  ))}
                </TabsList>
                
                {TABLES.map(table => (
                  <TabsContent key={table} value={table}>
                    <Card>
                      <CardHeader>
                        <CardTitle>dnexforms.{table} Schema</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="border rounded-md overflow-hidden">
                          <table className="min-w-full divide-y divide-gray-200">
                            <thead className="bg-gray-50">
                              <tr>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Column</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Type</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Nullable</th>
                              </tr>
                            </thead>
                            <tbody className="bg-white divide-y divide-gray-200">
                              {tableSchemas.find(schema => schema.table_name === table)?.columns.map((column, i) => (
                                <tr key={i}>
                                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">{column.column_name}</td>
                                  <td className="px-6 py-4 whitespace-nowrap text-sm">{column.data_type}</td>
                                  <td className="px-6 py-4 whitespace-nowrap text-sm">{column.is_nullable}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </CardContent>
                    </Card>
                  </TabsContent>
                ))}
              </Tabs>
            )}
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </div>
  );
} 