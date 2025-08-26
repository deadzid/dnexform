'use client';
import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Loader2, Edit, Trash2 } from "lucide-react";
import fieldSettings from '@/app/admin/fieldsetting/fieldSettings.json';

export default function DraftFormsPage() {
  const [forms, setForms] = useState<any[]>([]);
  const [profiles, setProfiles] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    async function fetchData() {
      setLoading(true);
      const [formsRes, usersRes] = await Promise.all([
        fetch("/api/forms", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            table: "forms",
            operation: "read",
            data: {},
          }),
        }),
        fetch("/api/admin/users")
      ]);
      const formsResult = await formsRes.json();
      const usersResult = await usersRes.json();
      setForms(formsResult.data || []);
      setProfiles(usersResult.profiles || []);
      setLoading(false);
    }
    fetchData();
  }, []);

  const draftForms = forms.filter(f => f.status === "Draft");
  const getUserName = (userId: string) => {
    const profile = profiles.find((p: any) => p.user_id === userId);
    return profile ? (profile.full_name || profile.email || userId) : userId;
  };

  const getCategoryBadge = (category: string) => {
    const cat = fieldSettings.formCategories.find(c => c.value === category);
    if (!cat) return <span>{category}</span>;
    return (
      <span style={{ backgroundColor: cat.color, color: cat.fontColor, borderRadius: 4, padding: '2px 8px', fontWeight: 500, fontSize: 12 }}>
        {cat.label}
      </span>
    );
  };

  const formatDateTime = (dateString: string) => {
    if (!dateString) return '-';
    const date = new Date(dateString);
    // Convert to GMT+8
    const utc = date.getTime() + (date.getTimezoneOffset() * 60000);
    const gmt8 = new Date(utc + (8 * 60 * 60000));
    const day = gmt8.getDate().toString().padStart(2, '0');
    const month = gmt8.toLocaleString('en-US', { month: 'short' });
    const year = gmt8.getFullYear();
    const hour = gmt8.getHours().toString().padStart(2, '0');
    const minute = gmt8.getMinutes().toString().padStart(2, '0');
    return `${day} ${month} ${year}, ${hour}:${minute}`;
  };

  const handleDelete = async (formId: string) => {
    if (!window.confirm("Are you sure you want to delete this draft form? This action cannot be undone.")) return;
    try {
      const res = await fetch("/api/forms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          table: "forms",
          operation: "delete",
          data: { id: formId },
        }),
      });
      const result = await res.json();
      if (result.success) {
        setForms(prev => prev.filter(f => f.id !== formId));
      } else {
        alert(result.error || "Failed to delete form.");
      }
    } catch (err: any) {
      alert(err.message || "Failed to delete form.");
    }
  };

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-4 text-card-foreground">Draft Forms</h1>
      {loading ? (
        <div className="flex justify-center items-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      ) : (
        <div className="rounded-lg border border-border bg-card dark:bg-card text-card-foreground mt-4 overflow-x-auto">
          <table className="w-full">
            <thead className="bg-muted dark:bg-muted text-card-foreground">
              <tr>
                <th className="p-2 text-left font-semibold">Title</th>
                <th className="p-2 text-left font-semibold">Category</th>
                <th className="p-2 text-left font-semibold">Created By</th>
                <th className="p-2 text-left font-semibold">Created At</th>
                <th className="p-2 text-left font-semibold">Updated At</th>
                <th className="p-2 text-left font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {draftForms.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center p-4 text-muted-foreground">No draft forms found.</td>
                </tr>
              ) : (
                draftForms.map(form => (
                  <tr key={form.id} className="border-b bg-card dark:bg-card text-card-foreground">
                    <td className="p-2">{form.title}</td>
                    <td className="p-2">{getCategoryBadge(form.category)}</td>
                    <td className="p-2">{getUserName(form.created_by)}</td>
                    <td className="p-2">{formatDateTime(form.created_at)}</td>
                    <td className="p-2">{formatDateTime(form.updated_at)}</td>
                    <td className="p-2 flex gap-2">
                      <Link href={`/admin/forms/edit/${form.id}`}><Button size="sm">Edit</Button></Link>
                      <Link href={`/admin/forms/view/${form.id}?from=draft`}><Button size="sm" variant="outline">View</Button></Link>
                      <Button size="sm" variant="destructive" onClick={() => handleDelete(form.id)}><Trash2 className="h-4 w-4" /></Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
} 