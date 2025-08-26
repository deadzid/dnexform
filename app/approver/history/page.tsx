"use client";
import { useEffect, useState } from "react";
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from '@/components/ui/table';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import fieldSettings from '@/app/admin/fieldsetting/fieldSettings.json';
import Link from "next/link";
import { ChevronRight } from "lucide-react";

export default function ApproverHistoryPage() {
  const [history, setHistory] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");

  useEffect(() => {
    fetch("/api/auth/session-info")
      .then(res => res.json())
      .then(data => setUserId(data.user?.id || null));
  }, []);

  useEffect(() => {
    if (!userId) return;
    setLoading(true);
    fetch("/api/approver/history", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId }),
    })
      .then(res => res.json())
      .then(data => {
        if (!data.success) throw new Error(data.error || "Failed to fetch history");
        setHistory(data.data || []);
      })
      .catch(() => setHistory([]))
      .finally(() => setLoading(false));
  }, [userId]);

  const filtered = history.filter((item) => {
    const term = searchTerm.toLowerCase();
    const formName = item.form_data_snapshot?.data_form?.name || "";
    const category = item.form_data_snapshot?.data_form?.category || "";
    return (
      formName.toLowerCase().includes(term) ||
      category.toLowerCase().includes(term) ||
      (item.approval_stage || "").toLowerCase().includes(term)
    );
  });

  const formatDateTime = (dateStr: string) => {
    if (!dateStr) return '-';
    const date = new Date(dateStr);
    // Convert to GMT+8 (Asia/Kuala_Lumpur)
    return date.toLocaleString('en-GB', {
      timeZone: 'Asia/Kuala_Lumpur',
      year: 'numeric',
      month: 'short',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false
    }).replace(/\//g, '-');
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-2xl font-semibold mb-4">My Approval History</h1>
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2 mb-4">
        <Input
          type="text"
          placeholder="Search by form, category, or stage..."
          value={searchTerm}
          onChange={e => setSearchTerm(e.target.value)}
          className="w-full md:w-64"
        />
      </div>
      <div className="overflow-x-auto rounded-lg border">
        <Table className="text-xs rounded-lg shadow-sm">
          <TableHeader>
            <TableRow className="bg-muted">
              <TableHead className="py-2 px-3">Form Name</TableHead>
              <TableHead className="py-2 px-3">Category</TableHead>
              <TableHead className="py-2 px-3">Approval Stage</TableHead>
              <TableHead className="py-2 px-3">Status</TableHead>
              <TableHead className="py-2 px-3">Date</TableHead>
              <TableHead className="py-2 px-3">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow><TableCell colSpan={6} className="text-center py-4 text-muted-foreground">No approval history</TableCell></TableRow>
            ) : (
              filtered.map((item, idx) => {
                const formName = item.form_data_snapshot?.data_form?.name || "-";
                const catValue = item.form_data_snapshot?.data_form?.category;
                const cat = fieldSettings.formCategories.find(c => c.value === catValue);
                const status = item.approval_status;
                const date = formatDateTime(item.approved_at);
                return (
                  <TableRow key={item.id || idx} className={idx % 2 === 0 ? 'bg-card' : 'bg-muted/60'}>
                    <TableCell className="font-medium text-primary">{formName}</TableCell>
                    <TableCell>
                      {cat ? (
                        <span className="inline-block rounded px-2 py-1 text-xs font-semibold" style={{ background: cat.color, color: cat.fontColor }}>{cat.label}</span>
                      ) : (catValue || '-')}
                    </TableCell>
                    <TableCell>{item.approval_stage || '-'}</TableCell>
                    <TableCell>{status.charAt(0).toUpperCase() + status.slice(1)}</TableCell>
                    <TableCell>{date}</TableCell>
                    <TableCell>
                      <Link href="#" className="text-primary font-medium flex items-center gap-1" title="View Snapshot (not implemented)">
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
      <div className="mt-2 text-sm text-gray-500">Showing {filtered.length} of {history.length} approvals</div>
    </div>
  );
} 