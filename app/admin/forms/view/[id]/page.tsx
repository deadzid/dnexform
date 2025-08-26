"use client";
import React, { useEffect, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import FormApplication from "@/components/form-builder/FormApplication";
import { Button } from "@/components/ui/button";
import Link from 'next/link';
import { Pencil, ArrowLeft } from 'lucide-react';

export default function AdminFormViewPage() {
  const { id } = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const from = searchParams?.get('from');
  const backHref = from === 'draft' ? '/admin/forms/draft' : '/admin/forms/published';
  const [form, setForm] = useState<any>(null);
  const [submission, setSubmission] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [userProfiles, setUserProfiles] = useState<any[]>([]);
  const [dataApprover, setDataApprover] = useState<any>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [userInfo, setUserInfo] = useState<any>(null);

  useEffect(() => {
    async function fetchData() {
      setLoading(true);
      setError(null);
      let formId = id;
      let submissionData = null;
      try {
        // Try to fetch as a submission first
        const subRes = await fetch("/api/forms", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ table: "forms_submissions", operation: "read", data: { id } }),
        });
        const subJson = await subRes.json();
        if (subJson.success && subJson.data && subJson.data.form_id) {
          submissionData = subJson.data;
          formId = subJson.data.form_id;
          setSubmission(submissionData);
        }
        // Now fetch the form
        const formRes = await fetch("/api/forms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ table: "forms", operation: "read", data: { id: formId } }),
      });
        const formJson = await formRes.json();
        let formData = formJson.data;
      if (Array.isArray(formData)) formData = formData[0];
      setForm(formData || null);
      } catch (err) {
        setError("Failed to load form or submission");
      } finally {
      setLoading(false);
      }
    }
    if (id) fetchData();
  }, [id]);

  useEffect(() => {
    async function fetchProfilesAndUsers() {
      const [usersRes, profilesRes, profileRes] = await Promise.all([
        fetch("/api/forms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ table: "users", operation: "read", data: {} }),
        }),
        fetch("/api/forms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ table: "users_profiles", operation: "read", data: {} }),
        }),
        fetch("/api/auth/profile")
      ]);
      const usersJson = await usersRes.json();
      const profilesJson = await profilesRes.json();
      const profileResult = await profileRes.json();
      const usersArr = Array.isArray(usersJson.data) ? usersJson.data : usersJson.data ? [usersJson.data] : [];
      const profiles = Array.isArray(profilesJson.data) ? profilesJson.data : profilesJson.data ? [profilesJson.data] : [];
      // Join users and profiles
      const joined = usersArr.map((u: any) => {
        const p = profiles.find((p: any) => p.user_id === u.id) || {};
        return { ...u, ...p };
      });
      setUserProfiles(joined);
      setUsers(usersArr);
      setUserInfo(profileResult.profile || null);
    }
    fetchProfilesAndUsers();
  }, []);

  // Publish handler
  const handlePublish = async () => {
    if (!form) return;
    setSubmitting(true);
    setError(null);
    try {
      const response = await fetch("/api/forms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          table: "forms",
          operation: "update",
          data: {
            id: form.id,
            status: "Published",
            version: (form.version || 0) + 1,
          },
        }),
      });
      const result = await response.json();
      if (!result.success) throw new Error(result.error || "Failed to publish form");
      setSuccess("Form published successfully!");
      setForm({ ...form, status: "Published", version: (form.version || 0) + 1 });
    } catch (err: any) {
      setError(err.message || "Failed to publish form");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <div className="p-8">Loading...</div>;
  if (!form) return <div className="p-8 text-red-500">Form not found.</div>;

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex justify-between items-center mb-6">
        <div className="flex items-center gap-4">
          <Link href={backHref}>
            <Button variant="outline"><ArrowLeft className="h-4 w-4 mr-1" />Back</Button>
          </Link>
          <h1 className="text-2xl font-bold">Admin Form View</h1>
        </div>
        <div className="flex gap-2 items-center">
          {submission && (
            <Link href={`/admin/forms/edit/${submission.id}`}>
              <Button size="icon" variant="ghost" title="Edit Submission">
                <Pencil className="h-5 w-5 text-yellow-600" />
              </Button>
            </Link>
          )}
          <Button onClick={handlePublish} disabled={submitting || form.status === "Published"}>
            {submitting ? "Publishing..." : form.status === "Published" ? "Published" : "Publish"}
          </Button>
        </div>
      </div>
      {error && <div className="text-red-500 mb-4">{error}</div>}
      {success && <div className="text-green-600 mb-4">{success}</div>}
        <FormApplication
          form={form}
          mode="admin"
          userInfo={userInfo}
          userProfiles={userProfiles}
          onApproverChange={setDataApprover}
          submissionData={submission}
          // Add more props as needed
        />
    </div>
  );
} 