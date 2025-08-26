"use client";

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { ToastAction } from '@/components/ui/toast';
import { toast } from '@/components/ui/use-toast';

export default function DbExecutorPage() {
  const [sql, setSql] = useState('');
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleExecute = async () => {
    if (!sql.trim()) {
      toast({
        title: "SQL Required",
        description: "Please enter a SQL query to execute.",
        variant: "destructive"
      });
      return;
    }

    setLoading(true);
    setError(null);
    
    try {
      const response = await fetch('/api/debug/db-executor', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ sql }),
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.message || 'Failed to execute SQL');
      }
      
      setResult(data);
      
      toast({
        title: "Query Executed",
        description: "SQL query executed successfully.",
      });
    } catch (err) {
      console.error('Error executing SQL:', err);
      setError(err instanceof Error ? err.message : 'Failed to execute SQL');
      
      toast({
        title: "Execution Failed",
        description: err instanceof Error ? err.message : 'Failed to execute SQL',
        variant: "destructive",
        action: <ToastAction altText="Try Again">Try Again</ToastAction>,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleCreateSchema = () => {
    setSql('CREATE SCHEMA IF NOT EXISTS dnexforms;');
  };

  const handleCreateFormsTable = () => {
    setSql(`
CREATE TABLE IF NOT EXISTS dnexforms.forms (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT,
  category TEXT NOT NULL,
  schema_user JSONB DEFAULT '{}',
  schema_non_financial JSONB DEFAULT '{}',
  schema_financial JSONB DEFAULT '{}',
  schema_document JSONB DEFAULT '{}',
  schema_approver JSONB DEFAULT '{}',
  created_by TEXT,
  embedded_vector VECTOR(1536),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);`);
  };

  const handleTestInsert = () => {
    setSql(`INSERT INTO dnexforms.forms (
  title, 
  description, 
  category, 
  schema_user, 
  schema_non_financial
) VALUES (
  'Test Form', 
  'This is a test form', 
  'admin', 
  '{"version": 1, "fields": []}'::jsonb, 
  '{"version": 1, "fields": []}'::jsonb
) RETURNING id, title, created_at`);
  };

  const handleListForms = () => {
    setSql('SELECT * FROM dnexforms.forms ORDER BY created_at DESC');
  };

  return (
    <div className="container mx-auto p-6">
      <h1 className="text-2xl font-bold mb-6">Database Executor Debug</h1>
      
      <div className="flex gap-4 mb-6">
        <Button onClick={handleCreateSchema}>Create Schema</Button>
        <Button onClick={handleCreateFormsTable}>Create Forms Table</Button>
        <Button onClick={handleTestInsert}>Test Insert</Button>
        <Button onClick={handleListForms}>List Forms</Button>
      </div>
      
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>SQL Query</CardTitle>
          </CardHeader>
          <CardContent>
            <Textarea
              value={sql}
              onChange={(e) => setSql(e.target.value)}
              placeholder="Enter SQL query here..."
              className="min-h-[200px] font-mono"
            />
            <Button 
              onClick={handleExecute} 
              className="mt-4 w-full"
              disabled={loading}
            >
              {loading ? 'Executing...' : 'Execute SQL'}
            </Button>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader>
            <CardTitle>Query Result</CardTitle>
          </CardHeader>
          <CardContent>
            {error ? (
              <div className="text-red-500 bg-red-50 p-4 rounded-md whitespace-pre-wrap font-mono">
                {error}
              </div>
            ) : result ? (
              <div className="bg-slate-50 p-4 rounded-md overflow-auto max-h-[400px]">
                <pre className="text-sm">
                  {JSON.stringify(result, null, 2)}
                </pre>
              </div>
            ) : (
              <div className="text-slate-500 p-4 text-center">
                No result to display yet
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
} 