"use client";
import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { FileText, Filter, Loader2, Plus, ArrowLeft, Home, AlertCircle, Bug } from 'lucide-react';
import { supabase } from '../../lib/supabaseClient';

/**
 * User forms page.
 * Lists available forms by category with tabs.
 */
// Category display names mapping (fallback to capitalized category if not found)
const categoryNames: Record<string, string> = {
  'it': 'IT',
  'hr': 'HR',
  'finance': 'Finance',
  'admin': 'Admin',
  'mis': 'MIS',
  'procurement': 'Procurement',
};

// Category color mapping
const categoryColors: Record<string, string> = {
  'admin': 'bg-blue-600',
  'hr': 'bg-green-600',
  'finance': 'bg-yellow-600',
  'mis': 'bg-purple-600',
  'it': 'bg-blue-600',
};

interface FormItem {
  id: string;
  title: string;
  description: string;
  category: string;
  created_at: string;
  updated_at: string;
  version: string;
  status: string;
}

// Error display component
const ErrorDisplay = ({ message }: { message: string }) => (
  <div className="rounded-lg border border-destructive bg-destructive/10 p-6 my-8 text-center">
    <div className="flex justify-center mb-4">
      <AlertCircle className="h-12 w-12 text-destructive" />
    </div>
    <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
    <p className="text-muted-foreground mb-4">{message}</p>
    <p className="text-sm text-muted-foreground mb-4">
      Please try refreshing the page or return to the dashboard.
    </p>
    <div className="flex justify-center">
      <Link
        href="/user"
        className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-primary hover:bg-primary/90"
      >
        <Home className="mr-2 h-4 w-4" />
        Return to Dashboard
      </Link>
    </div>
  </div>
);

const UserForms = () => {
  const [categories, setCategories] = useState<string[]>([]);
  const [active, setActive] = useState<string>('');
  const [forms, setForms] = useState<FormItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pageError, setPageError] = useState<string | null>(null);
  const [diagnostics, setDiagnostics] = useState<any>(null);
  const [showDiagnostics, setShowDiagnostics] = useState(false);
  const [runningDiagnostics, setRunningDiagnostics] = useState(false);
  // Search/filter state
  const [search, setSearch] = useState('');

  // Function to initialize sample data
  const initializeSampleData = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/debug/setup-db');
      const result = await response.json();
      if (result.success) {
        console.log('Sample forms created:', result.forms);
        await fetchForms(); // Reload forms after creating samples
      } else {
        console.error('Failed to create sample forms:', result.error);
        setError('Failed to create sample forms. Please try again.');
      }
    } catch (err) {
      console.error('Error initializing sample data:', err);
      setError('Failed to initialize sample data. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Function to run database diagnostics
  const runDiagnostics = async () => {
    try {
      setRunningDiagnostics(true);
      setDiagnostics(null);
      
      const response = await fetch('/api/debug/db-diagnostics');
      const result = await response.json();
      
      console.log('Database diagnostics:', result);
      setDiagnostics(result);
      setShowDiagnostics(true);
    } catch (err) {
      console.error('Error running diagnostics:', err);
      setError('Failed to run database diagnostics. Please try again.');
    } finally {
      setRunningDiagnostics(false);
    }
  };

  // Function to fetch forms from database
  const fetchForms = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/forms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          table: 'forms',
          operation: 'read',
          data: { status: 'Published' }
        })
      });
      const result = await response.json();
      if (!result.success) {
        throw new Error(result.error || result.message || 'Failed to fetch forms');
      }
      const formsData = Array.isArray(result.data) ? result.data : [result.data];
      setForms(formsData);
      // Compute unique categories from forms
      const uniqueCategories = Array.from(new Set(formsData.map((form: any) => form.category).filter(Boolean))) as string[];
      setCategories(uniqueCategories);
      // Set default active category if not set
      if (uniqueCategories.length > 0 && !uniqueCategories.includes(active)) {
        setActive(uniqueCategories[0] as string);
      }
      setError(null);
    } catch (err) {
      console.error('Error fetching forms:', err);
      setError('Failed to load forms. Please try again later.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchForms();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Filter forms by active category and search
  const filteredForms = Array.isArray(forms)
    ? forms.filter(form =>
        form.status === 'Published' &&
        (!active || form.category === active) &&
        (
          form.title.toLowerCase().includes(search.toLowerCase()) ||
          form.description.toLowerCase().includes(search.toLowerCase())
        )
      )
    : [];

  // Format date for display
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  // Render the diagnostics panel
  const DiagnosticsPanel = () => {
    if (!showDiagnostics) return null;
    
    return (
      <div className="mt-8 border border-yellow-300 bg-yellow-50 p-4 rounded-md">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center">
            <Bug className="h-5 w-5 text-yellow-600 mr-2" />
            <h3 className="font-medium text-yellow-800">Database Diagnostics</h3>
          </div>
          <button 
            onClick={() => setShowDiagnostics(false)}
            className="text-sm text-gray-500 hover:text-gray-800"
          >
            Close
          </button>
        </div>
        
        {!diagnostics && (
          <div className="text-center py-4">
            <p>No diagnostic data available</p>
          </div>
        )}
        
        {diagnostics && (
          <div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              <div className="bg-white p-3 rounded border">
                <h4 className="font-medium mb-2">Connection Status</h4>
                <div className="flex justify-between mb-1">
                  <span className="text-sm">Browser Client:</span>
                  <span className={`text-sm ${diagnostics.diagnostics.supabase_connection.success ? 'text-green-600' : 'text-red-600'}`}>
                    {diagnostics.diagnostics.supabase_connection.success ? 'Connected' : 'Failed'}
                  </span>
                </div>
                <div className="flex justify-between mb-1">
                  <span className="text-sm">Admin Client:</span>
                  <span className={`text-sm ${diagnostics.diagnostics.supabase_admin_connection.success ? 'text-green-600' : 'text-red-600'}`}>
                    {diagnostics.diagnostics.supabase_admin_connection.success ? 'Connected' : 'Failed'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm">SQL Queries:</span>
                  <span className={`text-sm ${diagnostics.diagnostics.query_methods.direct_query ? 'text-green-600' : 'text-amber-600'}`}>
                    {diagnostics.diagnostics.query_methods.direct_query ? 'Working' : 'Limited'}
                  </span>
                </div>
                {diagnostics.diagnostics.supabase_connection.error && (
                  <p className="text-xs text-red-500 mt-1">{diagnostics.diagnostics.supabase_connection.error}</p>
                )}
              </div>
              
              <div className="bg-white p-3 rounded border">
                <h4 className="font-medium mb-2">Schema Status</h4>
                <p className={`text-sm ${diagnostics.diagnostics.schema_exists.success ? 'text-green-600' : 'text-red-600'}`}>
                  {diagnostics.diagnostics.schema_exists.success ? 'dnexforms Schema Exists' : 'Schema Not Found'}
                </p>
                <p className={`text-sm ${diagnostics.diagnostics.forms_table_exists.success ? 'text-green-600' : 'text-red-600'}`}>
                  {diagnostics.diagnostics.forms_table_exists.success ? 'forms Table Exists' : 'Table Not Found'}
                </p>
              </div>
            </div>
            
            <div className="bg-white p-3 rounded border mb-4">
              <h4 className="font-medium mb-2">Available Tables</h4>
              {diagnostics.diagnostics.schema_info.tables.length > 0 ? (
                <ul className="text-sm">
                  {diagnostics.diagnostics.schema_info.tables.map((table: any, index: number) => (
                    <li key={index} className="mb-1">
                      <span className="font-medium">{table.table_name}</span> 
                      <span className="text-gray-500"> ({table.column_count} columns)</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-red-600">No tables found in dnexforms schema</p>
              )}
            </div>
            
            <div className="bg-white p-3 rounded border mb-4">
              <h4 className="font-medium mb-2">Form Data Sample</h4>
              <p className="text-sm mb-2">
                Total forms: <span className="font-medium">{diagnostics.diagnostics.forms_data_sample.count}</span>
              </p>
              
              {diagnostics.diagnostics.forms_data_sample.data && 
               diagnostics.diagnostics.forms_data_sample.data.length > 0 ? (
                <div className="text-xs overflow-auto max-h-32">
                  <pre>{JSON.stringify(diagnostics.diagnostics.forms_data_sample.data[0], null, 2)}</pre>
                </div>
              ) : (
                <p className="text-sm text-red-500">No form data available</p>
              )}
            </div>
            
            {diagnostics.recommendations && diagnostics.recommendations.length > 0 && (
              <div className="bg-blue-50 p-3 rounded border">
                <h4 className="font-medium mb-2">Recommendations</h4>
                <ul className="text-sm list-disc pl-5 space-y-1">
                  {diagnostics.recommendations.map((rec: string, index: number) => (
                    <li key={index}>{rec}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  // If there's a critical page error, show error display
  if (pageError) {
    return <ErrorDisplay message={pageError} />;
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-6">
        <Link
          href="/user"
          className="inline-flex items-center text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="mr-1 h-4 w-4" />
          Back to Dashboard
        </Link>
      </div>

      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6">
        <h1 className="text-2xl font-bold">Available Forms</h1>
      </div>
      
      {/* Search and filter bar */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-6 gap-4">
        <div className="flex gap-2 items-center w-full md:w-auto">
          <input
            type="text"
            placeholder="Search forms..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="border rounded px-3 py-2 w-full md:w-72"
          />
        </div>
        <div className="flex gap-2 items-center w-full md:w-auto">
          {categories.map(category => {
            // Count forms in this category, filtered by search
            const count = forms.filter(
              form => form.status === 'Published' && form.category === category && (
                form.title.toLowerCase().includes(search.toLowerCase()) ||
                form.description.toLowerCase().includes(search.toLowerCase())
              )
            ).length;
            return (
              <button
                key={category}
                className={`px-4 py-2 rounded font-semibold text-sm transition-colors ${
                  active === category
                    ? 'bg-primary text-white'
                    : 'bg-muted text-muted-foreground hover:bg-primary/10'
                }`}
                onClick={() => setActive(category)}
              >
                {categoryNames[category] || category.charAt(0).toUpperCase() + category.slice(1)}
                <span className="ml-2 inline-block bg-gray-200 text-gray-700 rounded-full px-2 py-0.5 text-xs align-middle">{count}</span>
              </button>
            );
          })}
        </div>
      </div>
      
      {/* Loading state */}
      {loading && (
        <div className="flex justify-center items-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      )}

      {/* Error state */}
      {error && !loading && (
        <div className="rounded-md bg-destructive/10 p-4 my-4">
          <div className="flex items-center">
            <AlertCircle className="h-5 w-5 text-destructive mr-2" />
            <p className="text-destructive">{error}</p>
          </div>
          <p className="text-sm text-muted-foreground mt-2">
            Please try refreshing the page or contact support if the issue persists.
          </p>
        </div>
      )}

      {/* No forms message */}
      {!loading && !error && filteredForms.length === 0 && (
        <div className="text-center py-12 border rounded-md bg-card">
          <p className="text-muted-foreground mb-2">No forms available in this category</p>
          <p className="text-sm mb-4">Click "Initialize Sample Forms" above to create sample forms</p>
        </div>
      )}

      {/* Card-based forms list */}
      {!loading && !error && filteredForms.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
          {filteredForms.map((form) => (
            <div key={form.id} className="rounded-xl shadow border border-gray-100 dark:border-gray-800 flex flex-col min-h-[180px] bg-white dark:bg-card">
              {/* Card Header */}
              <div className={`flex items-center justify-between px-4 py-2 rounded-t-xl ${categoryColors[form.category?.toLowerCase()] || 'bg-primary'} text-white`}>
                <h3 className="text-base font-semibold truncate">{form.title}</h3>
                {form.version && (
                  <span className="text-xs bg-white/20 text-white px-2 py-0.5 rounded font-medium">v{form.version}</span>
                )}
              </div>
              {/* Card Body */}
              <div className="flex-1 px-4 py-2 bg-white dark:bg-card text-gray-700 dark:text-card-foreground">
                <p className="text-gray-700 dark:text-card-foreground text-sm mb-2 line-clamp-2 min-h-[32px]">{form.description || <span className="italic text-gray-400 dark:text-gray-500">No description</span>}</p>
                <div className="flex flex-col gap-0.5 text-xs text-gray-500 dark:text-gray-400">
                  <span>Created: {form.created_at ? formatDate(form.created_at) : '-'}</span>
                  <span>Updated: {form.updated_at ? formatDate(form.updated_at) : '-'}</span>
                </div>
              </div>
              {/* Card Footer */}
              <div className="px-4 py-2 rounded-b-xl bg-gray-50 dark:bg-muted flex justify-end">
                <Link href={`/user/forms/${form.id}`} className="inline-block px-3 py-1.5 bg-primary text-white rounded font-medium shadow hover:bg-primary/90 transition-colors text-sm">Start Form</Link>
              </div>
            </div>
          ))}
        </div>
      )}
      
      {/* Diagnostics Panel */}
      <DiagnosticsPanel />
    </div>
  );
};

export default UserForms; 