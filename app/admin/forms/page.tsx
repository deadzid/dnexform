"use client";
import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Loader2, Edit, Eye } from "lucide-react";
import AdminSubmissions from "../submissions/page";

export default function AdminFormsPage() {
  const [tab, setTab] = useState("Published");
  const [forms, setForms] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const pageSize = 12;

  useEffect(() => {
    async function fetchForms() {
      setLoading(true);
      const response = await fetch("/api/forms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          table: "forms",
          operation: "read",
          data: {},
        }),
      });
      const result = await response.json();
      setForms(result.data || []);
      setLoading(false);
    }
    fetchForms();
  }, []);

  // Published forms (modern card grid)
  const publishedForms = forms.filter(f => f.status === "Published");
  // Draft forms (table/list)
  const draftForms = forms.filter(f => f.status === "Draft");

  // Pagination for published
  const totalPages = Math.ceil(publishedForms.length / pageSize);
  const paginatedPublished = publishedForms.slice((page - 1) * pageSize, page * pageSize);

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-4">
        <h1 className="text-2xl font-bold">Forms</h1>
        <Link href="/admin/forms/create">
          <Button variant="default">+ New Form</Button>
        </Link>
      </div>
      <Tabs value={tab} onValueChange={v => { setTab(v); setPage(1); }} className="w-full">
        <TabsList>
          <TabsTrigger value="Published">Published</TabsTrigger>
          <TabsTrigger value="Draft">Draft</TabsTrigger>
          <TabsTrigger value="Submissions">Submissions</TabsTrigger>
        </TabsList>
        {/* Published Tab */}
        <TabsContent value="Published" className="w-full">
          {loading ? (
            <div className="flex justify-center items-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <>
              {paginatedPublished.length === 0 ? (
                <div className="text-center py-12 border rounded-md bg-card">
                  <p className="text-muted-foreground mb-2">No published forms available</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                  {paginatedPublished.map(form => (
                    <div key={form.id} className="rounded-xl shadow border border-gray-100 flex flex-col min-h-[180px] bg-white">
                      <div className="flex items-center justify-between px-4 py-2 rounded-t-xl bg-primary text-white">
                        <h3 className="text-base font-semibold truncate">{form.title}</h3>
                        {form.version && (
                          <span className="text-xs bg-white/20 text-white px-2 py-0.5 rounded font-medium">v{form.version}</span>
                        )}
                      </div>
                      <div className="flex-1 px-4 py-2">
                        <p className="text-gray-700 text-sm mb-2 line-clamp-2 min-h-[32px]">{form.description || <span className="italic text-gray-400">No description</span>}</p>
                        <div className="flex flex-col gap-0.5 text-xs text-gray-500">
                          <span>Category: {form.category}</span>
                          <span>Created: {form.created_at ? new Date(form.created_at).toLocaleDateString() : '-'}</span>
                          <span>Updated: {form.updated_at ? new Date(form.updated_at).toLocaleDateString() : '-'}</span>
                        </div>
                      </div>
                      <div className="px-4 py-2 rounded-b-xl bg-gray-50 flex gap-2 justify-end">
                        <Link href={`/admin/forms/edit/${form.id}`}><Button size="sm" variant="default"><Edit className="h-4 w-4 mr-1" />Edit</Button></Link>
                        <Link href={`/admin/forms/view/${form.id}`}><Button size="sm" variant="outline"><Eye className="h-4 w-4 mr-1" />View</Button></Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              {/* Pagination Controls */}
              {totalPages > 1 && (
                <div className="flex justify-center items-center gap-2 mt-4">
                  <Button size="sm" variant="outline" onClick={() => setPage(page - 1)} disabled={page === 1}>&lt; Prev</Button>
                  <span className="text-sm">Page {page} of {totalPages}</span>
                  <Button size="sm" variant="outline" onClick={() => setPage(page + 1)} disabled={page === totalPages}>Next &gt;</Button>
                </div>
              )}
            </>
          )}
        </TabsContent>
        {/* Draft Tab */}
        <TabsContent value="Draft" className="w-full">
          {loading ? (
            <div className="flex justify-center items-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <table className="w-full mt-4 border">
              <thead>
                <tr className="bg-gray-100">
                  <th className="p-2 text-left">Title</th>
                  <th className="p-2 text-left">Category</th>
                  <th className="p-2 text-left">Created By</th>
                  <th className="p-2 text-left">Created At</th>
                  <th className="p-2 text-left">Updated At</th>
                  <th className="p-2 text-left">Actions</th>
                </tr>
              </thead>
              <tbody>
                {draftForms.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center p-4 text-gray-500">No draft forms found.</td>
                  </tr>
                ) : (
                  draftForms.map(form => (
                    <tr key={form.id} className="border-b">
                      <td className="p-2">{form.title}</td>
                      <td className="p-2">{form.category}</td>
                      <td className="p-2">{form.created_by}</td>
                      <td className="p-2">{form.created_at ? new Date(form.created_at).toLocaleDateString() : '-'}</td>
                      <td className="p-2">{form.updated_at ? new Date(form.updated_at).toLocaleDateString() : '-'}</td>
                      <td className="p-2 flex gap-2">
                        <Link href={`/admin/forms/edit/${form.id}`}><Button size="sm">Edit</Button></Link>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}
        </TabsContent>
        {/* Submissions Tab */}
        <TabsContent value="Submissions" className="w-full">
          <AdminSubmissions />
        </TabsContent>
      </Tabs>
    </div>
  );
} 