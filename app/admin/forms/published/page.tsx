'use client';
import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Loader2, Edit, Eye } from "lucide-react";
import fieldSettings from "../../fieldsetting/fieldSettings.json";

const categoryColorMap = Object.fromEntries(
  fieldSettings.formCategories.map(cat => [cat.value, { color: cat.color, fontColor: cat.fontColor }])
);

// Category display names mapping for proper caps
const categoryNames: Record<string, string> = {
  'it': 'IT',
  'hr': 'HR',
  'finance': 'Finance',
  'admin': 'Admin',
  'mis': 'MIS',
  'procurement': 'Procurement',
};

export default function PublishedFormsPage() {
  const [forms, setForms] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const pageSize = 12;
  const [categories, setCategories] = useState<string[]>([]);
  const [active, setActive] = useState<string>('');
  const [search, setSearch] = useState('');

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
      const published = (result.data || []).filter((f: any) => f.status === 'Published');
      const uniqueCategories = Array.from(new Set(published.map((form: any) => form.category).filter(Boolean))) as string[];
      setCategories(uniqueCategories);
      if (uniqueCategories.length > 0 && !uniqueCategories.includes(active)) {
        setActive(uniqueCategories[0]);
      }
      setLoading(false);
    }
    fetchForms();
  }, []);

  const publishedForms = forms.filter(f => f.status === "Published");
  const filteredForms = publishedForms.filter(f =>
    (!active || f.category === active) &&
    (
      f.title.toLowerCase().includes(search.toLowerCase()) ||
      f.description.toLowerCase().includes(search.toLowerCase())
    )
  );
  const totalPages = Math.ceil(filteredForms.length / pageSize);
  const paginatedPublished = filteredForms.slice((page - 1) * pageSize, page * pageSize);

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-4 text-card-foreground">Published Forms</h1>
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
            const count = publishedForms.filter(
              f => f.category === category && (
                f.title.toLowerCase().includes(search.toLowerCase()) ||
                f.description.toLowerCase().includes(search.toLowerCase())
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
      {loading ? (
        <div className="flex justify-center items-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      ) : (
        <>
          {paginatedPublished.length === 0 ? (
            <div className="text-center py-12 border rounded-md bg-card dark:bg-card text-card-foreground">
              <p className="text-muted-foreground mb-2">No published forms available</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {paginatedPublished.map(form => {
                const cat = categoryColorMap[form.category] || { color: '#e5e7eb', fontColor: '#222' };
                return (
                  <div key={form.id} className="rounded-xl shadow border border-border flex flex-col min-h-[180px] bg-card dark:bg-card text-card-foreground">
                    <div className="flex items-center justify-between px-4 py-2 rounded-t-xl" style={{ background: cat.color, color: cat.fontColor }}>
                      <h3 className="text-base font-semibold truncate">{form.title}</h3>
                      {form.version && (
                        <span className="text-xs bg-card/20 dark:bg-card/20 px-2 py-0.5 rounded font-medium" style={{ color: cat.fontColor }}>v{form.version}</span>
                      )}
                    </div>
                    <div className="flex-1 px-4 py-2">
                      <p className="text-card-foreground text-sm mb-2 line-clamp-2 min-h-[32px]">{form.description || <span className="italic text-muted-foreground">No description</span>}</p>
                      <div className="flex flex-col gap-0.5 text-xs text-muted-foreground">
                        <span>Category: {form.category}</span>
                        <span>Created: {form.created_at ? new Date(form.created_at).toLocaleDateString() : '-'}</span>
                        <span>Updated: {form.updated_at ? new Date(form.updated_at).toLocaleDateString() : '-'}</span>
                      </div>
                    </div>
                    <div className="px-4 py-2 rounded-b-xl bg-muted dark:bg-muted flex gap-2 justify-end">
                      <Link href={`/admin/forms/edit/${form.id}`}><Button size="sm" variant="default"><Edit className="h-4 w-4 mr-1" />Edit</Button></Link>
                      <Link href={`/admin/forms/view/${form.id}?from=published`}><Button size="sm" variant="outline"><Eye className="h-4 w-4 mr-1" />View</Button></Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
          {totalPages > 1 && (
            <div className="flex justify-center items-center gap-2 mt-4">
              <Button size="sm" variant="outline" onClick={() => setPage(page - 1)} disabled={page === 1}>&lt; Prev</Button>
              <span className="text-sm">Page {page} of {totalPages}</span>
              <Button size="sm" variant="outline" onClick={() => setPage(page + 1)} disabled={page === totalPages}>Next &gt;</Button>
            </div>
          )}
        </>
      )}
    </div>
  );
} 