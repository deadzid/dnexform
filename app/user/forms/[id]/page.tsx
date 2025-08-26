"use client";
import React, { useEffect, useState, useMemo, use as useUnwrap } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent } from "@/components/ui/tabs";
import SectionedFormBuilder from "@/components/form-builder/SectionedFormBuilder";
import FinancialTableBuilder from "@/components/form-builder/FinancialTableBuilder";
import DocumentRequirementsBuilder from "@/components/form-builder/DocumentRequirementsBuilder";
import Link from "next/link";
import FormApplication from "@/components/form-builder/FormApplication";

export default function UserFormApplicationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = useUnwrap(params);
  const searchParams = useSearchParams();
  const submissionIdFromQuery = searchParams.get('submissionId');
  const router = useRouter();
  const [form, setForm] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [step, setStep] = useState(0);
  const [nonFinancialData, setNonFinancialData] = useState<any>({});
  const [financialData, setFinancialData] = useState<any>({});
  const [documentData, setDocumentData] = useState<any>([]);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submissionId, setSubmissionId] = useState<string | null>(null);
  const [userInfo, setUserInfo] = useState<any>(null);
  const [profileDebug, setProfileDebug] = useState<any>(null);
  const [dataApprover, setDataApprover] = useState<any>([]);
  const [userProfiles, setUserProfiles] = useState<any[]>([]);
  const [debugPayload, setDebugPayload] = useState<any>(null);
  const [debugResponse, setDebugResponse] = useState<any>(null);
  const [submissionData, setSubmissionData] = useState<any>(null);

  // Fetch form schema, user info, and existing submission
  useEffect(() => {
    async function fetchFormUserAndSubmission() {
      setLoading(true);
      try {
        // Fetch form schema
        const formRes = await fetch("/api/forms", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            table: "forms",
            operation: "read",
            data: { id },
          }),
        });
        const formResult = await formRes.json();
        let formData = formResult.data;
        if (Array.isArray(formData)) formData = formData[0];
        setForm(formData || null);

        // Fetch user profile
        const profileRes = await fetch("/api/auth/profile");
        const profileResult = await profileRes.json();
        setUserInfo(profileResult.profile || null);
        setProfileDebug(profileResult);

        // If editing, fetch the specific submission by id
        if (submissionIdFromQuery) {
          const subRes = await fetch("/api/forms", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              table: "forms_submissions",
              operation: "read",
              data: { id: submissionIdFromQuery },
            }),
          });
          const subResult = await subRes.json();
          let sub = Array.isArray(subResult.data) ? subResult.data[0] : subResult.data;
          if (sub && sub.id) {
            setSubmissionId(sub.id);
            setSubmissionData(sub);
          }
        }
      } catch (err) {
        setError("Failed to load form, user, or submission info");
      } finally {
        setLoading(false);
      }
    }
    if (id) fetchFormUserAndSubmission();
  }, [id, submissionIdFromQuery]);

  // Fetch user profiles for approver dropdown
  useEffect(() => {
    async function fetchProfilesAndUsers() {
      const [usersRes, profilesRes] = await Promise.all([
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
      ]);
      const usersJson = await usersRes.json();
      const profilesJson = await profilesRes.json();
      const users = Array.isArray(usersJson.data) ? usersJson.data : usersJson.data ? [usersJson.data] : [];
      const profiles = Array.isArray(profilesJson.data) ? profilesJson.data : profilesJson.data ? [profilesJson.data] : [];
      // Join users and profiles
      const joined = users.map((u: any) => {
        const p = profiles.find((p: any) => p.user_id === u.id) || {};
        return { ...u, ...p };
      });
      setUserProfiles(joined);
    }
    fetchProfilesAndUsers();
  }, []);

  // Steps: User info (readonly), Non-financial, Financial, Documents, Review
  const steps = [
    { label: "User Info", key: "user_info" },
    { label: "Non-Financial", key: "non_financial" },
    { label: "Financial", key: "financial" },
    { label: "Documents", key: "documents" },
    { label: "Review", key: "review" },
  ];

  const documentRequirements = useMemo(() => {
    if (Array.isArray(form?.schema_document)) return form.schema_document;
    if (typeof form?.schema_document === "string") {
      try {
        const arr = JSON.parse(form.schema_document);
        return Array.isArray(arr) ? arr : [];
      } catch {
        return [];
      }
    }
    return [];
  }, [form?.schema_document]);

  // Handler for ApproverFlowBuilder to update dataApprover
  const handleApproverFlowChange = (flow: any) => {
    setDataApprover(flow);
  };

  // Handle submit
  const handleSubmit = async () => {
    setSubmitting(true);
    setError(null);
    try {
      // Get user id from session-info
      const sessionRes = await fetch("/api/auth/session-info", { method: "POST" });
      const sessionData = await sessionRes.json();
      if (!sessionData.success || !sessionData.user?.id) throw new Error("Session invalid or expired");
      const userId = sessionData.user.id;
      // Build payload
      const payload: any = {
        form_id: form.id,
        user_id: userId,
        data_user: userInfo,
        data_non_financial: nonFinancialData,
        data_financial: financialData,
        data_document: documentData,
        data_approver: dataApprover,
        status: "pending",
      };
      if (submissionId) payload.id = submissionId;
      setDebugPayload(payload);
      // Submit via CRUD API
      const response = await fetch("/api/forms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          table: "submissions",
          operation: submissionId ? "update" : "create",
          data: payload,
        }),
      });
      const result = await response.json();
      setDebugResponse(result);
      if (!result.success) throw new Error(result.error || "Failed to submit form");
      setSuccess("Form submitted successfully!");
      setSubmissionId(result.data?.id);
      setTimeout(() => router.push(`/user/forms/${form.id}/success`), 1500);
    } catch (err: any) {
      setError(err.message || "Failed to submit form");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <div className="p-8">Loading...</div>;
  if (!form) return <div className="p-8 text-red-500">Form not found.</div>;

  return (
    <div className="container mx-auto px-4 py-8">
      <FormApplication
        form={form}
        mode="user"
        userInfo={userInfo}
        userProfiles={userProfiles}
        onApproverChange={handleApproverFlowChange}
        onSubmit={handleSubmit}
        submissionData={submissionData}
        // Add more props as needed
      />
    </div>
  );
} 