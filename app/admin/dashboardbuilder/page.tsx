'use client';
import React, { useState, useEffect } from 'react';
import dynamic from 'next/dynamic';
import { Responsive, WidthProvider } from 'react-grid-layout';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Select } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import 'react-grid-layout/css/styles.css';
import 'react-resizable/css/styles.css';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { LineChart, BarChart, PieChart, ScatterChart, Map, CandlestickChart, Radar, Box, Grid, Network, Share2, GitBranch, Table2 } from 'lucide-react';
import { createBrowserClient } from '@supabase/ssr';
import { DB_TABLES } from '@/lib/database';

// Dynamically import ECharts to avoid SSR issues
const ReactECharts = dynamic(() => import('echarts-for-react'), { ssr: false });

const ResponsiveGridLayout = WidthProvider(Responsive);

const chartTypes = [
  { type: 'line', label: 'Line', icon: <LineChart className="w-5 h-5 mr-2" /> },
  { type: 'bar', label: 'Bar', icon: <BarChart className="w-5 h-5 mr-2" /> },
  { type: 'pie', label: 'Pie', icon: <PieChart className="w-5 h-5 mr-2" /> },
  { type: 'scatter', label: 'Scatter', icon: <ScatterChart className="w-5 h-5 mr-2" /> },
  { type: 'geo', label: 'GEO/Map', icon: <Map className="w-5 h-5 mr-2" /> },
  { type: 'candlestick', label: 'Candlestick', icon: <CandlestickChart className="w-5 h-5 mr-2" /> },
  { type: 'radar', label: 'Radar', icon: <Radar className="w-5 h-5 mr-2" /> },
  { type: 'boxplot', label: 'Boxplot', icon: <Box className="w-5 h-5 mr-2" /> },
  { type: 'heatmap', label: 'Heatmap', icon: <Grid className="w-5 h-5 mr-2" /> },
  { type: 'graph', label: 'Graph', icon: <Network className="w-5 h-5 mr-2" /> },
  { type: 'lines', label: 'Lines', icon: <Share2 className="w-5 h-5 mr-2" /> },
  { type: 'tree', label: 'Tree', icon: <GitBranch className="w-5 h-5 mr-2" /> },
  { type: 'treemap', label: 'Treemap', icon: <Table2 className="w-5 h-5 mr-2" /> },
];

const getSampleOption = (type: string) => {
  switch (type) {
    case 'bar':
      return {
        xAxis: { type: 'category', data: ['A', 'B', 'C'] },
        yAxis: { type: 'value' },
        series: [
          { data: [120, 200, 150], type: 'bar', itemStyle: { color: '#5470C6' } },
        ],
      };
    case 'line':
      return {
        xAxis: { type: 'category', data: ['Jan', 'Feb', 'Mar'] },
        yAxis: { type: 'value' },
        series: [
          { data: [40, 80, 60], type: 'line', smooth: true, itemStyle: { color: '#91cc75' } },
        ],
      };
    case 'pie':
      return {
        tooltip: { trigger: 'item' },
        legend: { top: '5%', left: 'center' },
        series: [
          {
            name: 'Access From',
            type: 'pie',
            radius: ['40%', '70%'],
            avoidLabelOverlap: false,
            itemStyle: { borderRadius: 10, borderColor: '#fff', borderWidth: 2 },
            label: { show: false, position: 'center' },
            emphasis: { label: { show: true, fontSize: 18, fontWeight: 'bold' } },
            labelLine: { show: false },
            data: [
              { value: 30, name: 'A' },
              { value: 70, name: 'B' },
            ],
          },
        ],
      };
    default:
      return {};
  }
};

export default function DashboardBuilderPage() {
  // State for each dashboard tab (can be separated later)
  const [adminLayout, setAdminLayout] = useState([
    { i: '0', x: 0, y: 0, w: 4, h: 6, chartType: 'bar' },
  ]);
  const [adminCharts, setAdminCharts] = useState([
    { key: '0', type: 'bar' },
  ]);
  const [adminNextKey, setAdminNextKey] = useState(1);

  // Placeholder for user and approver dashboard states
  // const [userLayout, setUserLayout] = useState([]);
  // const [approverLayout, setApproverLayout] = useState([]);

  const [role, setRole] = useState('user');
  const [username, setUsername] = useState('');

  const [themeLoaded, setThemeLoaded] = useState(false);
  const [configSidebar, setConfigSidebar] = useState<{ open: boolean, chartKey?: string }>({ open: false });
  const [tableList, setTableList] = useState<string[]>([]);
  const [tableLoading, setTableLoading] = useState(false);
  const [tableError, setTableError] = useState<string | null>(null);
  const [selectedTable, setSelectedTable] = useState<string | null>(null);
  const [columns, setColumns] = useState<{ column_name: string; data_type: string }[]>([]);
  const [columnsLoading, setColumnsLoading] = useState(false);
  const [columnsError, setColumnsError] = useState<string | null>(null);
  const [selectedColumns, setSelectedColumns] = useState<string[]>([]);

  // Register ECharts theme on client
  useEffect(() => {
    let mounted = true;
    async function loadTheme() {
      if (typeof window !== 'undefined') {
        const echarts = await import('echarts');
        await import('./theme.js'); // registers 'macarons' theme
        if (mounted) setThemeLoaded(true);
      }
    }
    loadTheme();
    return () => { mounted = false; };
  }, []);

  // Fetch table list from the dashboard API when config sidebar opens
  useEffect(() => {
    if (configSidebar.open) {
      setTableLoading(true);
      setTableError(null);
      fetch('/api/dashboard')
        .then(res => res.json())
        .then(json => {
          if (json.success) {
            setTableList(json.tables);
          } else {
            setTableError(json.error || 'Failed to fetch tables');
            setTableList([]);
          }
        })
        .catch(err => {
          setTableError(err.message || 'Unknown error');
          setTableList([]);
        })
        .finally(() => setTableLoading(false));
    }
  }, [configSidebar.open]);

  // Fetch columns when a table is selected
  useEffect(() => {
    if (selectedTable) {
      setColumnsLoading(true);
      setColumnsError(null);
      fetch(`/api/dashboard/columns?table=${encodeURIComponent(selectedTable.split('.').pop() || selectedTable)}`)
        .then(res => res.json())
        .then(json => {
          if (json.success) {
            setColumns(json.columns);
          } else {
            setColumnsError(json.error || 'Failed to fetch columns');
            setColumns([]);
          }
        })
        .catch(err => {
          setColumnsError(err.message || 'Unknown error');
          setColumns([]);
        })
        .finally(() => setColumnsLoading(false));
    } else {
      setColumns([]);
      setSelectedColumns([]);
    }
  }, [selectedTable]);

  const addAdminChart = (type: string) => {
    const key = String(adminNextKey);
    setAdminCharts([...adminCharts, { key, type }]);
    setAdminLayout([...adminLayout, { i: key, x: 0, y: Infinity, w: 4, h: 6, chartType: type }]);
    setAdminNextKey(adminNextKey + 1);
  };

  const onAdminLayoutChange = (newLayout: any) => {
    setAdminLayout(newLayout.map((l: any) => ({ ...l, chartType: adminLayout.find((item) => item.i === l.i)?.chartType || 'bar' })));
  };

  return (
    <div className="flex h-full min-h-screen">
      <main className="flex-1 p-6 overflow-auto w-full">
        <h1 className="text-2xl font-bold mb-4">Dashboard Builder</h1>
        <Tabs defaultValue="admin" className="w-full">
          <TabsList className="mb-4">
            <TabsTrigger value="admin">Admin Dashboard</TabsTrigger>
            <TabsTrigger value="user">User Dashboard</TabsTrigger>
            <TabsTrigger value="approver">Approver Dashboard</TabsTrigger>
          </TabsList>
          <TabsContent value="admin">
            <div className="flex">
              {/* Sidebar */}
              <aside className="w-64 bg-sidebar p-4 border-r border-sidebar-border flex flex-col gap-4">
                <h2 className="font-bold text-lg mb-4">Chart Palette</h2>
                <div className="flex flex-col gap-3">
                  {chartTypes.map((chart) => (
                    <div
                      key={chart.type}
                      onClick={() => addAdminChart(chart.type)}
                      className="flex items-center cursor-pointer rounded-lg px-4 py-2 transition-colors bg-white hover:bg-primary/10 text-sidebar-foreground border border-transparent hover:border-primary"
                    >
                      {chart.icon}
                      <span className="text-base font-medium ml-2">{chart.label}</span>
                    </div>
                  ))}
                </div>
              </aside>
              {/* Canvas */}
              <section className="flex-1 p-4 relative">
                <ResponsiveGridLayout
                  className="layout"
                  layouts={{ lg: adminLayout }}
                  breakpoints={{ lg: 1200, md: 996, sm: 768, xs: 480 }}
                  cols={{ lg: 12, md: 10, sm: 6, xs: 2 }}
                  rowHeight={30}
                  onLayoutChange={onAdminLayoutChange}
                >
                  {adminCharts.map((chart) => (
                    <div key={chart.key} data-grid={adminLayout.find(l => l.i === chart.key)}>
                      <Card className="h-full flex flex-col items-center justify-center cursor-pointer" onClick={() => setConfigSidebar({ open: true, chartKey: chart.key })}>
                        <div className="w-full h-64">
                          {themeLoaded && (
                            <ReactECharts option={getSampleOption(chart.type)} style={{ height: '100%', width: '100%' }} theme="macarons" />
                          )}
                        </div>
                      </Card>
                    </div>
                  ))}
                </ResponsiveGridLayout>
                {/* Config Sidebar (scaffold) */}
                {configSidebar.open && (
                  <div className="fixed top-0 right-0 w-96 h-full bg-white shadow-lg z-50 p-6 flex flex-col">
                    <div className="flex justify-between items-center mb-4">
                      <h3 className="text-lg font-bold">Chart Configuration</h3>
                      <button className="text-xl" onClick={() => setConfigSidebar({ open: false })}>&times;</button>
                    </div>
                    <div className="flex-1">
                      <label className="block font-medium mb-2">Data Source (Table)</label>
                      {tableLoading ? (
                        <div className="text-sm text-muted-foreground mb-2">Loading tables...</div>
                      ) : tableError ? (
                        <div className="text-sm text-red-500 mb-2">{tableError}</div>
                      ) : (
                        <select
                          className="w-full border rounded px-2 py-2 mb-4"
                          value={selectedTable || ''}
                          onChange={e => setSelectedTable(e.target.value)}
                        >
                          <option value="">Select a table</option>
                          {tableList.map((table) => (
                            <option key={table} value={table}>{table}</option>
                          ))}
                        </select>
                      )}
                      {selectedTable && (
                        <div className="mt-4">
                          <label className="block font-medium mb-2">Columns</label>
                          {columnsLoading ? (
                            <div className="text-sm text-muted-foreground mb-2">Loading columns...</div>
                          ) : columnsError ? (
                            <div className="text-sm text-red-500 mb-2">{columnsError}</div>
                          ) : (
                            <div className="flex flex-col gap-2 max-h-40 overflow-y-auto">
                              {columns.map(col => (
                                <label key={col.column_name} className="flex items-center gap-2">
                                  <input
                                    type="checkbox"
                                    value={col.column_name}
                                    checked={selectedColumns.includes(col.column_name)}
                                    onChange={e => {
                                      if (e.target.checked) {
                                        setSelectedColumns([...selectedColumns, col.column_name]);
                                      } else {
                                        setSelectedColumns(selectedColumns.filter(c => c !== col.column_name));
                                      }
                                    }}
                                  />
                                  <span>{col.column_name} <span className="text-xs text-muted-foreground">({col.data_type})</span></span>
                                </label>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                      <p className="text-muted-foreground mt-2">(Query, columns, and chart options will go here.)</p>
                    </div>
                  </div>
                )}
              </section>
            </div>
          </TabsContent>
          <TabsContent value="user">
            <div className="flex flex-col items-center justify-center h-96 text-muted-foreground">
              <p>User dashboard canvas (to be implemented)</p>
            </div>
          </TabsContent>
          <TabsContent value="approver">
            <div className="flex flex-col items-center justify-center h-96 text-muted-foreground">
              <p>Approver dashboard canvas (to be implemented)</p>
            </div>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
} 