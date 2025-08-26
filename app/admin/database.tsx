'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DB_TABLES } from '@/lib/database';
import { createClient } from '@supabase/supabase-js';

interface TableStat {
  table_name: string;
  row_count: number;
  error?: string;
}

export default function DatabaseDashboard() {
  const [tableStats, setTableStats] = useState<TableStat[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Initialize Supabase client
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );

  useEffect(() => {
    async function fetchTableStats() {
      try {
        setIsLoading(true);
        
        // Query the public schema tables
        const { data: tables, error: tablesError } = await supabase
          .from('information_schema.tables')
          .select('table_name')
          .eq('table_schema', 'public')
          .order('table_name');
          
        if (tablesError) {
          console.error('Error querying tables:', tablesError);
          setError(`Failed to query tables: ${tablesError.message}`);
          return;
        }
        
        if (!tables || tables.length === 0) {
          console.log('No tables found in public schema');
          setTableStats([]);
          return;
        }
        
        // Get count for each table
        try {
          const statsPromises = tables.map(async (table) => {
            try {
              const { count, error } = await supabase
                .from(table.table_name)
                .select('*', { count: 'exact', head: true });
                
              if (error) {
                console.warn(`Error counting records in ${table.table_name}:`, error);
                return {
                  table_name: table.table_name,
                  row_count: 0,
                  error: error.message
                };
              }
              
              return {
                table_name: table.table_name,
                row_count: count || 0
              };
            } catch (tableError) {
              console.warn(`Exception counting records in ${table.table_name}:`, tableError);
              return {
                table_name: table.table_name,
                row_count: 0,
                error: tableError instanceof Error ? tableError.message : 'Unknown error'
              };
            }
          });
          
          const stats = await Promise.all(statsPromises);
          setTableStats(stats);
        } catch (countError) {
          console.error('Error processing table counts:', countError);
          setError('Error calculating table record counts');
        }
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'Unknown error';
        console.error('Error fetching table stats:', {
          message: errorMessage,
          error: err
        });
        setError(`Failed to fetch database statistics: ${errorMessage}`);
      } finally {
        setIsLoading(false);
      }
    }
    
    fetchTableStats();
  }, []);

  return (
    <div className="space-y-4">
      <h2 className="text-3xl font-bold tracking-tight">Database Dashboard</h2>
      
      <Tabs defaultValue="tables" className="w-full">
        <TabsList>
          <TabsTrigger value="tables">Tables</TabsTrigger>
          <TabsTrigger value="stats">Statistics</TabsTrigger>
        </TabsList>
        
        <TabsContent value="tables" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Database Tables</CardTitle>
              <CardDescription>
                Overview of all tables in the database and their record counts
              </CardDescription>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="flex justify-center items-center h-40">
                  <p>Loading table statistics...</p>
                </div>
              ) : error ? (
                <div className="bg-red-50 p-4 rounded-md text-red-800">
                  <p>{error}</p>
                </div>
              ) : (
                <Table>
                  <TableCaption>Database tables overview</TableCaption>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Table Name</TableHead>
                      <TableHead className="text-right">Record Count</TableHead>
                      <TableHead className="text-right">Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {tableStats.map((stat) => (
                      <TableRow key={stat.table_name}>
                        <TableCell className="font-medium">{stat.table_name}</TableCell>
                        <TableCell className="text-right">{stat.row_count}</TableCell>
                        <TableCell className="text-right">
                          {stat.error ? (
                            <span className="text-xs text-red-500 inline-block max-w-[200px] truncate" title={stat.error}>
                              Error: {stat.error}
                            </span>
                          ) : (
                            <span className="text-xs text-green-500">OK</span>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                    {tableStats.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={3} className="text-center py-4">
                          No tables found in the database
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              )}
            </CardContent>
            <CardFooter>
              <Button 
                onClick={() => window.location.reload()}
                variant="outline"
              >
                Refresh Data
              </Button>
            </CardFooter>
          </Card>
        </TabsContent>
        
        <TabsContent value="stats" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Database Statistics</CardTitle>
              <CardDescription>
                System database statistics and metrics
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium">Total Tables</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{tableStats.length}</div>
                  </CardContent>
                </Card>
                
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium">Total Records</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">
                      {tableStats.reduce((sum, stat) => sum + stat.row_count, 0)}
                    </div>
                  </CardContent>
                </Card>
                
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium">Largest Table</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">
                      {tableStats.length > 0 
                        ? tableStats.reduce((max, stat) => 
                            max.row_count > stat.row_count ? max : stat
                          ).table_name
                        : 'N/A'
                      }
                    </div>
                  </CardContent>
                </Card>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
} 