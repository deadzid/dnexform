'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';

export default function ApiTestsPage() {
  const [endpoint, setEndpoint] = useState('/api/forms/status');
  const [method, setMethod] = useState('GET');
  const [payload, setPayload] = useState('{\n  "id": "YOUR-FORM-ID"\n}');
  const [queryParams, setQueryParams] = useState('id=YOUR-FORM-ID');
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // List of common API endpoints to test
  const apiEndpoints = [
    { name: 'Check Form Status', url: '/api/forms/status', method: 'GET', params: 'id=YOUR-FORM-ID' },
    { name: 'Check Form Status (POST)', url: '/api/forms/status', method: 'POST', body: '{\n  "id": "YOUR-FORM-ID"\n}' },
    { name: 'Batch Form Status', url: '/api/forms/batch-status', method: 'POST', body: '{\n  "ids": ["FORM-ID-1", "FORM-ID-2"]\n}' },
    { name: 'Database Schema', url: '/api/debug/check-schema', method: 'GET' },
    { name: 'Session Info', url: '/api/debug/session-info', method: 'GET' }
  ];
  
  const handleApiTestSelection = (index: number) => {
    const selected = apiEndpoints[index];
    setEndpoint(selected.url);
    setMethod(selected.method);
    if (selected.params) setQueryParams(selected.params);
    if (selected.body) setPayload(selected.body);
  };
  
  const executeApiTest = async () => {
    setLoading(true);
    setError(null);
    setResult(null);
    
    try {
      // Build the full URL with query parameters for GET requests
      let url = endpoint;
      if (method === 'GET' && queryParams) {
        url = `${endpoint}${endpoint.includes('?') ? '&' : '?'}${queryParams}`;
      }
      
      const response = await fetch('/api/debug/api-tests', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          endpoint: url,
          method,
          payload: method !== 'GET' ? JSON.parse(payload) : undefined
        })
      });
      
      const data = await response.json();
      setResult(data);
      
      if (!data.success) {
        setError(data.message || 'API test failed');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred during the API test');
    } finally {
      setLoading(false);
    }
  };
  
  return (
    <div className="container mx-auto py-6 space-y-8">
      <div>
        <h1 className="text-3xl font-bold mb-2">API Tests</h1>
        <p className="text-gray-600">
          Test API endpoints to verify functionality and debug issues.
        </p>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="md:col-span-1">
          <CardHeader>
            <CardTitle>API Configuration</CardTitle>
            <CardDescription>Configure the API request</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="apiTemplate">Common API Endpoints</Label>
              <Select onValueChange={(value) => handleApiTestSelection(parseInt(value))}>
                <SelectTrigger id="apiTemplate">
                  <SelectValue placeholder="Select an API to test" />
                </SelectTrigger>
                <SelectContent>
                  {apiEndpoints.map((endpoint, index) => (
                    <SelectItem key={index} value={index.toString()}>
                      {endpoint.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="endpoint">API Endpoint</Label>
              <Input 
                id="endpoint" 
                value={endpoint} 
                onChange={(e) => setEndpoint(e.target.value)}
                placeholder="e.g., /api/forms/status" 
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="method">HTTP Method</Label>
              <Select value={method} onValueChange={setMethod}>
                <SelectTrigger id="method">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="GET">GET</SelectItem>
                  <SelectItem value="POST">POST</SelectItem>
                  <SelectItem value="PUT">PUT</SelectItem>
                  <SelectItem value="DELETE">DELETE</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <Tabs defaultValue={method === 'GET' ? 'params' : 'payload'}>
              <TabsList className="w-full">
                <TabsTrigger value="params" className="flex-1">Query Parameters</TabsTrigger>
                <TabsTrigger value="payload" className="flex-1">Request Body</TabsTrigger>
              </TabsList>
              
              <TabsContent value="params" className="mt-4 space-y-2">
                <Label htmlFor="queryParams">Query Parameters</Label>
                <Input 
                  id="queryParams"
                  value={queryParams}
                  onChange={(e) => setQueryParams(e.target.value)}
                  placeholder="e.g., id=1234&filter=active"
                  disabled={method !== 'GET'}
                />
                <p className="text-xs text-gray-500">
                  For GET requests only. Format: key1=value1&key2=value2
                </p>
              </TabsContent>
              
              <TabsContent value="payload" className="mt-4 space-y-2">
                <Label htmlFor="payload">Request Body (JSON)</Label>
                <Textarea 
                  id="payload"
                  value={payload}
                  onChange={(e) => setPayload(e.target.value)}
                  rows={6}
                  className="font-mono text-sm"
                  placeholder="{ }"
                  disabled={method === 'GET'}
                />
                <p className="text-xs text-gray-500">
                  For POST, PUT, DELETE requests. Must be valid JSON.
                </p>
              </TabsContent>
            </Tabs>
          </CardContent>
          <CardFooter>
            <Button 
              onClick={executeApiTest}
              disabled={loading}
              className="w-full"
            >
              {loading ? 'Testing...' : 'Execute API Test'}
            </Button>
          </CardFooter>
        </Card>
        
        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle>API Test Results</CardTitle>
            <CardDescription>Response from the API endpoint</CardDescription>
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
                  <Badge className={
                    (result.statusCode >= 200 && result.statusCode < 300) || result.success 
                      ? 'bg-green-500' 
                      : 'bg-red-500'
                  }>
                    {result.statusCode || (result.success ? 'Success' : 'Failed')}
                  </Badge>
                  {result.elapsed && (
                    <Badge variant="outline">
                      {result.elapsed}
                    </Badge>
                  )}
                  <span className="text-sm text-gray-500">
                    {new Date().toLocaleTimeString()}
                  </span>
                </div>
                
                <div className="border rounded-md">
                  <div className="bg-gray-100 p-2 font-medium border-b">
                    Response Data
                  </div>
                  <pre className="p-4 overflow-auto max-h-[400px] text-sm">
                    {JSON.stringify(result.data || result, null, 2)}
                  </pre>
                </div>
                
                {result.headers && (
                  <div className="border rounded-md">
                    <div className="bg-gray-100 p-2 font-medium border-b">
                      Response Headers
                    </div>
                    <div className="p-4 text-sm">
                      {Object.entries(result.headers).map(([key, value]) => (
                        <div key={key} className="mb-1">
                          <strong>{key}:</strong> {value as string}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
            
            {!error && !result && (
              <div className="text-center py-8 text-gray-500">
                {loading ? 'Testing API endpoint...' : 'Execute an API test to see results'}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
      
      <Card>
        <CardHeader>
          <CardTitle>API Test Guide</CardTitle>
          <CardDescription>Tips for using the API test tool</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div>
              <h3 className="font-medium mb-1">Testing Form Status API</h3>
              <p className="text-sm text-gray-600">
                You can use either GET with query params or POST with a JSON body to check form status.
                Make sure to replace "YOUR-FORM-ID" with an actual form ID from your database.
              </p>
            </div>
            
            <div>
              <h3 className="font-medium mb-1">Testing Batch Status API</h3>
              <p className="text-sm text-gray-600">
                Batch status checks require a POST request with an array of form IDs.
                This is useful for checking multiple forms at once.
              </p>
            </div>
            
            <div>
              <h3 className="font-medium mb-1">Testing CRUD Operations</h3>
              <p className="text-sm text-gray-600">
                For testing CRUD operations, use the Database CRUD Debugger tool which provides
                a more specialized interface for these operations.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
} 