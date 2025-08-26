'use client';
import React, { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Eye, Pencil, Trash2, Clock, CheckCircle, XCircle, Folder, ChevronDown } from 'lucide-react';
import Link from 'next/link';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';

const statusIcons: Record<string, React.JSX.Element> = {
  draft: <Pencil className="inline w-4 h-4 mr-1" />,
  submitted: <Clock className="inline w-4 h-4 mr-1" />,
  approved: <CheckCircle className="inline w-4 h-4 mr-1" />,
  rejected: <XCircle className="inline w-4 h-4 mr-1" />,
  all: <Folder className="inline w-4 h-4 mr-1" />,
};

const statusOrder = ['all', 'draft', 'submitted', 'approved', 'rejected'];

function groupByStatus(subs: any[]): Record<string, any[]> {
  const grouped: Record<string, any[]> = { all: subs };
  for (const status of ['draft', 'submitted', 'approved', 'rejected']) {
    grouped[status] = subs.filter((s: any) => s.status === status);
  }
  return grouped;
}

export default function AdminSubmissionsPage() {
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [forms, setForms] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [grouped, setGrouped] = useState<Record<string, any[]>>({ all: [] });
  const [tab, setTab] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('date');
  const [statusSettings, setStatusSettings] = useState<{ value: string; label: string; color: string }[]>([]);

  // Fetch all submissions, forms, and users
  useEffect(() => {
    setLoading(true);
    Promise.all([
      fetch('/api/forms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          table: 'forms_submissions',
          operation: 'read',
          data: {},
        }),
      }).then(res => res.json()),
      fetch('/api/forms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          table: 'forms',
          operation: 'read',
          data: {},
        }),
      }).then(res => res.json()),
      fetch('/api/forms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          table: 'users',
          operation: 'read',
          data: {},
        }),
      }).then(res => res.json()),
    ])
      .then(([subsRes, formsRes, usersRes]) => {
        if (!subsRes.success) throw new Error(subsRes.error || 'Failed to fetch submissions');
        if (!formsRes.success) throw new Error(formsRes.error || 'Failed to fetch forms');
        if (!usersRes.success) throw new Error(usersRes.error || 'Failed to fetch users');
        setSubmissions(Array.isArray(subsRes.data) ? subsRes.data : [subsRes.data]);
        setForms(Array.isArray(formsRes.data) ? formsRes.data : [formsRes.data]);
        setUsers(Array.isArray(usersRes.data) ? usersRes.data : [usersRes.data]);
        setError(null);
      })
      .catch(err => {
        setError(err.message || 'Failed to load data');
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    setGrouped(groupByStatus(submissions));
  }, [submissions]);

  useEffect(() => {
    fetch('/api/admin/fieldsetting')
      .then(res => res.json())
      .then(data => setStatusSettings(data.submissionStatuses || []));
  }, []);

  // Helper to get form title
  const getFormTitle = (formId: string) => {
    const form = forms.find((f: any) => f.id === formId);
    return form ? form.title : 'Unknown Form';
  };

  // Helper to get user info
  const getUserInfo = (userId: string) => {
    const user = users.find((u: any) => u.id === userId);
    if (!user) return 'Unknown User';
    return user.full_name || user.email || user.id;
  };

  // Helper to format date
  const formatDate = (date: string) => new Date(date).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });

  // Helper to get status label and color
  const getStatusSetting = (status: string) => statusSettings.find(s => s.value === status);

  // Filtered and sorted submissions for current tab
  const filtered = (grouped[tab] || []).filter((sub: any) => {
    const form = forms.find((f: any) => f.id === sub.form_id);
    const user = users.find((u: any) => u.id === sub.user_id);
    return (
      (form?.title || '').toLowerCase().includes(search.toLowerCase()) ||
      (user?.full_name || '').toLowerCase().includes(search.toLowerCase()) ||
      (user?.email || '').toLowerCase().includes(search.toLowerCase())
    );
  });
  const sorted = [...filtered].sort((a, b) => {
    if (sort === 'date') return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    if (sort === 'form') {
      const formA = forms.find((f: any) => f.id === a.form_id)?.title || '';
      const formB = forms.find((f: any) => f.id === b.form_id)?.title || '';
      return formA.localeCompare(formB);
    }
    return 0;
  });

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-2xl font-semibold mb-4">All Submissions</h1>
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2 mb-4">
        <Input
          type="text"
          placeholder="Search by form or user..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="w-full md:w-64"
        />
        <div className="flex items-center gap-2">
          <Button variant="outline" className="flex items-center gap-1" onClick={() => setSort(sort === 'date' ? 'form' : 'date')}>
            Sort by {sort === 'date' ? 'Date' : 'Form Name'} <ChevronDown className="w-4 h-4" />
          </Button>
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
            <Table className="text-xs rounded-lg shadow-sm">
              <TableHeader>
                <TableRow className="bg-muted">
                  <TableHead className="py-2 px-3"><input type="checkbox" disabled /></TableHead>
                  <TableHead className="py-2 px-3">#</TableHead>
                  <TableHead className="py-2 px-3">User</TableHead>
                  <TableHead className="py-2 px-3">Form Name</TableHead>
                  <TableHead className="py-2 px-3">Submission Date</TableHead>
                  <TableHead className="py-2 px-3">Form Version</TableHead>
                  <TableHead className="py-2 px-3">Status</TableHead>
                  <TableHead className="py-2 px-3">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sorted.length === 0 ? (
                  <TableRow><TableCell colSpan={8} className="text-center py-4 text-muted-foreground">No submissions</TableCell></TableRow>
                ) : (
                  sorted.map((sub: any, idx: number) => {
                    const form = forms.find((f: any) => f.id === sub.form_id) || {};
                    const user = users.find((u: any) => u.id === sub.user_id) || {};
                    return (
                      <TableRow key={sub.id} className={idx % 2 === 0 ? 'bg-card' : 'bg-muted/60'}>
                        <TableCell><input type="checkbox" /></TableCell>
                        <TableCell className="font-semibold text-xs text-muted-foreground">{sub.id}</TableCell>
                        <TableCell className="flex items-center gap-3">
                          <Avatar className="w-8 h-8">
                            <AvatarImage src={user.photo_image} alt={user.full_name || user.email || user.id} />
                            <AvatarFallback>{(user.full_name || user.email || '?').slice(0, 2).toUpperCase()}</AvatarFallback>
                          </Avatar>
                          <div>
                            <div className="font-medium">{user.full_name || user.email || user.id}</div>
                            <div className="text-xs text-muted-foreground">{user.email}</div>
                          </div>
                        </TableCell>
                        <TableCell>{form.title || 'Unknown Form'}</TableCell>
                        <TableCell>{formatDate(sub.created_at)}</TableCell>
                        <TableCell>{form.version || '-'}</TableCell>
                        <TableCell>
                          <Badge style={{ background: getStatusSetting(sub.status)?.color || '#e5e7eb', color: getStatusSetting(sub.status)?.fontColor || '#222' }}>
                            {getStatusSetting(sub.status)?.label || (sub.status?.charAt(0).toUpperCase() + sub.status?.slice(1))}
                          </Badge>
                        </TableCell>
                        <TableCell className="flex gap-2">
                          <Link href={`/admin/forms/view/${sub.form_id}`}><Button size="icon" variant="ghost"><Eye className="h-4 w-4 text-primary" /></Button></Link>
                          <Link href={`/admin/forms/view/${sub.id}`}><Button size="icon" variant="ghost"><Pencil className="h-4 w-4 text-yellow-600 dark:text-yellow-400" /></Button></Link>
                          <Button size="icon" variant="ghost" className="hover:bg-destructive/20" onClick={() => {/* TODO: handle delete */}}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
} 