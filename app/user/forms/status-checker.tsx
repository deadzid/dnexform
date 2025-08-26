'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';

interface FormStatusInfo {
  id: string;
  success: boolean;
  status: string | null;
  error: string | null;
}

export default function FormStatusChecker() {
  const [formId, setFormId] = useState<string>('');
  const [formIds, setFormIds] = useState<string[]>([]);
  const [singleFormStatus, setSingleFormStatus] = useState<FormStatusInfo | null>(null);
  const [batchFormStatuses, setBatchFormStatuses] = useState<FormStatusInfo[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [inputIdValue, setInputIdValue] = useState<string>('');

  // Check a single form status
  const checkSingleFormStatus = async () => {
    if (!formId) {
      setError('Please enter a form ID');
      return;
    }

    setError(null);
    setLoading(true);
    setSingleFormStatus(null);

    try {
      const response = await fetch(`/api/forms/status?id=${formId}`);
      const data = await response.json();

      if (data.success && data.data) {
        setSingleFormStatus({
          id: data.data.id,
          success: true,
          status: data.data.status,
          error: null
        });
      } else {
        setSingleFormStatus({
          id: formId,
          success: false,
          status: null,
          error: data.message || 'Error checking form status'
        });
      }
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Failed to check form status');
      setSingleFormStatus(null);
    } finally {
      setLoading(false);
    }
  };

  // Add an ID to the batch list
  const addIdToBatch = () => {
    if (!inputIdValue.trim()) {
      return;
    }
    if (!formIds.includes(inputIdValue)) {
      setFormIds([...formIds, inputIdValue]);
    }
    setInputIdValue('');
  };

  // Remove an ID from the batch list
  const removeIdFromBatch = (id: string) => {
    setFormIds(formIds.filter((formId) => formId !== id));
  };

  // Check batch form statuses
  const checkBatchFormStatuses = async () => {
    if (formIds.length === 0) {
      setError('Please add at least one form ID to check');
      return;
    }

    setError(null);
    setLoading(true);
    setBatchFormStatuses([]);

    try {
      const response = await fetch('/api/forms/batch-status', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ ids: formIds }),
      });

      const data = await response.json();

      if (data.success && data.data) {
        setBatchFormStatuses(data.data);
      } else {
        setError(data.message || 'Error checking batch form statuses');
      }
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Failed to check batch form statuses');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-bold">Form Status Checker</h1>
      
      {/* Single form status checker */}
      <Card>
        <CardHeader>
          <CardTitle>Check Single Form Status</CardTitle>
          <CardDescription>Enter a form ID to check its status</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid w-full items-center gap-4">
            <div className="flex flex-col space-y-1.5">
              <Label htmlFor="formId">Form ID</Label>
              <Input
                id="formId"
                placeholder="Enter form ID"
                value={formId}
                onChange={(e) => setFormId(e.target.value)}
              />
            </div>
          </div>
        </CardContent>
        <CardFooter className="flex justify-between">
          <Button 
            variant="outline" 
            onClick={() => setFormId('')}
            disabled={loading}
          >
            Clear
          </Button>
          <Button 
            onClick={checkSingleFormStatus}
            disabled={!formId || loading}
          >
            {loading ? 'Checking...' : 'Check Status'}
          </Button>
        </CardFooter>
      </Card>

      {/* Single form result */}
      {singleFormStatus && (
        <Card>
          <CardHeader>
            <CardTitle>Form Status Result</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <p><strong>Form ID:</strong> {singleFormStatus.id}</p>
              {singleFormStatus.success ? (
                <p>
                  <strong>Status:</strong>{' '}
                  <Badge className={
                    singleFormStatus.status === 'active' ? 'bg-green-500' : 
                    singleFormStatus.status === 'deleted' ? 'bg-red-500' : 
                    'bg-yellow-500'
                  }>
                    {singleFormStatus.status || 'Unknown'}
                  </Badge>
                </p>
              ) : (
                <p className="text-red-500">{singleFormStatus.error}</p>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Batch form status checker */}
      <Card>
        <CardHeader>
          <CardTitle>Check Multiple Form Statuses</CardTitle>
          <CardDescription>Add multiple form IDs to check their statuses in a single request</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid w-full items-center gap-4">
            <div className="flex flex-col space-y-1.5">
              <Label htmlFor="batchFormId">Form ID</Label>
              <div className="flex space-x-2">
                <Input
                  id="batchFormId"
                  placeholder="Enter form ID to add"
                  value={inputIdValue}
                  onChange={(e) => setInputIdValue(e.target.value)}
                />
                <Button 
                  onClick={addIdToBatch}
                  disabled={!inputIdValue.trim() || loading}
                >
                  Add
                </Button>
              </div>
            </div>

            {formIds.length > 0 && (
              <div className="flex flex-col space-y-1.5">
                <Label>Selected Form IDs</Label>
                <div className="flex flex-wrap gap-2">
                  {formIds.map((id) => (
                    <Badge key={id} variant="outline" className="flex items-center gap-1">
                      {id}
                      <button 
                        onClick={() => removeIdFromBatch(id)}
                        className="text-xs text-gray-500 hover:text-gray-700"
                      >
                        ✕
                      </button>
                    </Badge>
                  ))}
                </div>
              </div>
            )}
          </div>
        </CardContent>
        <CardFooter className="flex justify-between">
          <Button 
            variant="outline" 
            onClick={() => {
              setFormIds([]);
              setInputIdValue('');
              setBatchFormStatuses([]);
            }}
            disabled={loading}
          >
            Clear All
          </Button>
          <Button 
            onClick={checkBatchFormStatuses}
            disabled={formIds.length === 0 || loading}
          >
            {loading ? 'Checking...' : 'Check Batch Status'}
          </Button>
        </CardFooter>
      </Card>

      {/* Batch results */}
      {batchFormStatuses.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Batch Status Results</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {batchFormStatuses.map((status) => (
                <div key={status.id} className="border p-3 rounded-md">
                  <p><strong>Form ID:</strong> {status.id}</p>
                  {status.success ? (
                    <p>
                      <strong>Status:</strong>{' '}
                      <Badge className={
                        status.status === 'active' ? 'bg-green-500' : 
                        status.status === 'deleted' ? 'bg-red-500' : 
                        'bg-yellow-500'
                      }>
                        {status.status || 'Unknown'}
                      </Badge>
                    </p>
                  ) : (
                    <p className="text-red-500">{status.error}</p>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Error message */}
      {error && (
        <div className="p-4 border border-red-300 bg-red-50 rounded-md text-red-800">
          {error}
        </div>
      )}
    </div>
  );
} 