'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { AlertCircle, Settings, RefreshCw, Database } from 'lucide-react';

interface TableStats {
  table_name: string;
  description: string | null;
  row_count: number;
  size_bytes: number;
  last_vacuum: string | null;
  last_modified: string | null;
}

export default function DatabaseDashboard() {
  const [tableStats, setTableStats] = useState<TableStats[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchTableStats = async () => {
    try {
      setIsLoading(true);
      setError(null);

      // First get the configured tables from admin_settings
      const settingsResponse = await fetch('/api/admin/settings/database');
      const settingsData = await settingsResponse.json();
      
      if (!settingsData.success) {
        throw new Error(settingsData.error || 'Failed to fetch database settings');
      }

      const configuredTables = settingsData.value?.tables || [];
      
      // Then get statistics for each configured table
      const statsResponse = await fetch('/api/admin/database/stats', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tables: configuredTables.map((t: any) => t.table_name) })
      });
      
      const statsData = await statsResponse.json();
      
      if (!statsData.success) {
        throw new Error(statsData.error || 'Failed to fetch table statistics');
      }

      // Combine settings and stats data
      const combinedStats = configuredTables.map((table: any) => ({
        table_name: table.table_name,
        description: table.description,
        row_count: statsData.stats[table.table_name]?.row_count || 0,
        size_bytes: statsData.stats[table.table_name]?.size_bytes || 0,
        last_vacuum: statsData.stats[table.table_name]?.last_vacuum || null,
        last_modified: statsData.stats[table.table_name]?.last_modified || null,
      }));

      setTableStats(combinedStats);
    } catch (err) {
      console.error('Error fetching table stats:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch database information');
    } finally {
      setIsLoading(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchTableStats();
    setRefreshing(false);
  };

  useEffect(() => {
    fetchTableStats();
  }, []);

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const formatDate = (dateString: string | null) => {
    if (!dateString) return 'Never';
    return new Date(dateString).toLocaleString();
  };

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Database Information</h1>
        <div className="flex gap-2">
          <Link href="/admin/database/settings">
            <Button variant="outline" className="flex items-center gap-2">
              <Settings className="h-4 w-4" />
              Settings
            </Button>
          </Link>
          <Button 
            onClick={handleRefresh} 
            disabled={isLoading || refreshing}
            className="flex items-center gap-2"
          >
            <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Error</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {isLoading ? (
          <Card className="col-span-full">
            <CardContent className="pt-6">
              <div className="text-center">Loading database information...</div>
            </CardContent>
          </Card>
        ) : tableStats.length === 0 ? (
          <Card className="col-span-full">
            <CardContent className="pt-6">
              <div className="text-center">
                No tables configured. Go to settings to add tables.
              </div>
            </CardContent>
          </Card>
        ) : (
          tableStats.map((table) => (
            <Card key={table.table_name}>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Database className="h-5 w-5" />
                  {table.table_name}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {table.description && (
                    <p className="text-sm text-muted-foreground">
                      {table.description}
                    </p>
                  )}
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span className="text-sm font-medium">Rows:</span>
                      <span className="text-sm">{table.row_count.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm font-medium">Size:</span>
                      <span className="text-sm">{formatBytes(table.size_bytes)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm font-medium">Last Vacuum:</span>
                      <span className="text-sm">{formatDate(table.last_vacuum)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm font-medium">Last Modified:</span>
                      <span className="text-sm">{formatDate(table.last_modified)}</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
} 