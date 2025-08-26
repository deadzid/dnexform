"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { 
  CheckCircle, 
  XCircle, 
  Clock, 
  Search, 
  Filter, 
  Plus,
  ChevronRight
} from "lucide-react";
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from '@/components/ui/table';
import fieldSettings from '@/app/admin/fieldsetting/fieldSettings.json';

const statusColors: Record<string, string> = {
  approved: "bg-green-100 text-green-800",
  pending: "bg-yellow-100 text-yellow-800",
  rejected: "bg-red-100 text-red-800",
};

const statusIcons: Record<string, React.JSX.Element> = {
  draft: <Clock className="inline w-4 h-4 mr-1" />,
  submitted: <Clock className="inline w-4 h-4 mr-1" />,
  'ongoing approval': <Clock className="inline w-4 h-4 mr-1" />,
  approved: <CheckCircle className="inline w-4 h-4 mr-1" />,
  rejected: <XCircle className="inline w-4 h-4 mr-1" />,
  all: <Filter className="inline w-4 h-4 mr-1" />,
};
const statusOrder = ['all', 'ongoing approval', 'approved', 'rejected'];

function groupByStatus(subs: any[]): Record<string, any[]> {
  const grouped: Record<string, any[]> = { all: subs };
  for (const status of ['ongoing approval', 'approved', 'rejected']) {
    grouped[status] = subs.filter((s: any) => s.status === status);
  }
  return grouped;
}

export default function ApproverRequestsPage() {
  const [requests, setRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [error, setError] = useState("");
  const [userId, setUserId] = useState<string | null>(null);
  const [statusSettings, setStatusSettings] = useState<{ value: string; label: string; color: string; fontColor: string }[]>([]);
  const [tab, setTab] = useState<string>('all');
  const [sort, setSort] = useState('date');

  // Fetch current user ID
  useEffect(() => {
    fetch("/api/auth/session-info")
      .then(res => res.json())
      .then(data => setUserId(data.user?.id || null));
  }, []);

  // Fetch all data
  useEffect(() => {
    if (!userId) return;
    setLoading(true);
    fetch("/api/approver/requests", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId }),
    })
      .then(res => res.json())
      .then(data => {
        if (!data.success) throw new Error(data.error || "Failed to fetch requests");
        setRequests(data.data.submissions || []);
        setError("");
      })
      .catch(err => {
        setError(err.message || "Failed to load data");
      })
      .finally(() => setLoading(false));
  }, [userId]);

  useEffect(() => {
    fetch('/api/admin/fieldsetting')
      .then(res => res.json())
      .then(data => setStatusSettings(data.submissionStatuses || []));
  }, []);

  // Helper: Get requestor name from data_user
  const getRequestor = (submission: any) => {
    const user = submission.data_user;
    if (!user) return submission.user_id;
    return user.full_name || user.first_name || user.email_alt || user.email || user.user_id || submission.user_id;
  };
  // Helper: Get total value from financial data
  const getTotalValue = (data_financial: any) => {
    try {
      const fin = typeof data_financial === "string" ? JSON.parse(data_financial) : data_financial;
      if (!fin || typeof fin !== "object") return 0;
      if (Array.isArray(fin)) {
        return fin.reduce((sum, row) => sum + (Number(row.amount) || 0), 0);
      }
      if (Array.isArray(fin.rows)) {
        return fin.rows.reduce((sum: number, row: any) => sum + (Number(row.amount) || 0), 0);
      }
      return 0;
    } catch {
      return 0;
    }
  };
  // Helper: Format currency
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(amount);
  };
  // Helper: Format date
  const formatDate = (date: string) => new Date(date).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });

  // Helper: Get status label and color
  const getStatusSetting = (status: string) => statusSettings.find(s => s.value === status);

  // Helper: Get category label and color from submission
  const getCategorySetting = (submission: any) => {
    const cat = submission.category || submission.data_user?.category;
    return fieldSettings.formCategories.find(c => c.value === cat);
  };

  // Grouped by status for tabs
  const grouped = groupByStatus(requests.filter((r: any) => r.status !== 'draft'));

  // Filtered and sorted requests for current tab
  const filtered = (grouped[tab] || []).filter((req: any) => {
    const term = searchTerm.toLowerCase();
    return (
      (req.form_title || '').toLowerCase().includes(term) ||
      getRequestor(req).toLowerCase().includes(term) ||
      (req.category || '').toLowerCase().includes(term)
    );
  });
  const sorted = [...filtered].sort((a, b) => {
    if (sort === 'date') return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    if (sort === 'form') {
      const formA = a.form_title || '';
      const formB = b.form_title || '';
      return formA.localeCompare(formB);
    }
    return 0;
  });

  if (loading) {
    return (
      <div className="container mx-auto p-4 flex justify-center items-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-700 mx-auto mb-4"></div>
          <p>Loading requests...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-2xl font-semibold mb-4">Service Requests for Approval</h1>
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2 mb-4">
        <Input
          type="text"
          placeholder="Search by form, requestor, or category..."
          value={searchTerm}
          onChange={e => setSearchTerm(e.target.value)}
          className="w-full md:w-64"
        />
        <div className="flex items-center gap-2">
          <button type="button" className="flex items-center gap-1 border rounded px-3 py-1 text-sm" onClick={() => setSort(sort === 'date' ? 'form' : 'date')}>
            Sort by {sort === 'date' ? 'Date' : 'Form Name'} <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
      <Tabs value={tab} onValueChange={setTab} className="w-full">
        <TabsList className="mb-4">
          {statusOrder.map(status => {
            const setting = getStatusSetting(status);
            return (
              <TabsTrigger key={status} value={status} className="flex items-center">
                {statusIcons[status]}
                {setting?.label || status.charAt(0).toUpperCase() + status.slice(1)}
                <span className="ml-1 bg-gray-200 rounded-full px-2 text-xs">
                  {grouped[status]?.length || 0}
                </span>
              </TabsTrigger>
            );
          })}
        </TabsList>
        {statusOrder.map(status => (
          <TabsContent key={status} value={status} className="w-full">
            <div className="overflow-x-auto rounded-lg border">
              <Table className="text-xs rounded-lg shadow-sm">
                <TableHeader>
                  <TableRow className="bg-muted">
                    <TableHead className="py-2 px-3">Form Name</TableHead>
                    <TableHead className="py-2 px-3">Requestor</TableHead>
                    <TableHead className="py-2 px-3">Category</TableHead>
                    <TableHead className="py-2 px-3">Date</TableHead>
                    <TableHead className="py-2 px-3">Value</TableHead>
                    <TableHead className="py-2 px-3">Status</TableHead>
                    <TableHead className="py-2 px-3">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sorted.length === 0 ? (
                    <TableRow><TableCell colSpan={7} className="text-center py-4 text-muted-foreground">No requests</TableCell></TableRow>
                  ) : (
                    sorted.map((req: any, idx: number) => {
                      return (
                        <TableRow key={req.id} className={idx % 2 === 0 ? 'bg-card' : 'bg-muted/60'}>
                          <TableCell className="font-medium text-primary">{req.data_form?.name || '-'}</TableCell>
                          <TableCell>{getRequestor(req)}</TableCell>
                          <TableCell>
                            {(() => {
                              const catValue = req.data_form?.category;
                              const cat = fieldSettings.formCategories.find(c => c.value === catValue);
                              return cat ? (
                                <span className="inline-block rounded px-2 py-1 text-xs font-semibold" style={{ background: cat.color, color: cat.fontColor }}>
                                  {cat.label}
                                </span>
                              ) : (
                                catValue || '-'
                              );
                            })()}
                          </TableCell>
                          <TableCell>{formatDate(req.created_at)}</TableCell>
                          <TableCell>
                            {(() => {
                              const value = getTotalValue(req.data_financial);
                              return `RM ${value.toLocaleString('en-MY', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
                            })()}
                          </TableCell>
                          <TableCell>
                            <Badge style={{ background: getStatusSetting(req.status)?.color || '#e5e7eb', color: (getStatusSetting(req.status) as any)?.fontColor || '#222' }}>
                              {getStatusSetting(req.status)?.label || (req.status?.charAt(0).toUpperCase() + req.status?.slice(1))}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Link href={`/approver/requests/${req.id}`} className="text-primary font-medium flex items-center gap-1">
                              View <ChevronRight className="h-4 w-4" />
                            </Link>
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </div>
          </TabsContent>
        ))}
      </Tabs>
      <div className="mt-2 text-sm text-gray-500">Showing {filtered.length} of {requests.length} requests</div>
    </div>
  );
} 