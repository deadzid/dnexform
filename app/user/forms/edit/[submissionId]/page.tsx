'use client';
import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import FormEdit from '@/components/form-builder/FormEdit';

export default function UserFormEditPage() {
  const params = useParams();
  const router = useRouter();
  const submissionId = params.submissionId as string;
  const [submission, setSubmission] = useState<any>(null);
  const [form, setForm] = useState<any>(null);
  const [userInfo, setUserInfo] = useState<any>(null);
  const [userProfiles, setUserProfiles] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isRejected, setIsRejected] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/auth/session-info')
      .then(res => res.json())
      .then(data => setUserId(data.user?.id || null));
  }, []);

  useEffect(() => {
    if (!submissionId || !userId) return;
    
    async function fetchData() {
      setLoading(true);
      try {
        // Fetch submission
        const subRes = await fetch('/api/forms', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ table: 'forms_submissions', operation: 'read', data: { id: submissionId, user_id: userId } }),
        });
        const subJson = await subRes.json();
        if (!subJson.success || !subJson.data) throw new Error(subJson.error || 'Submission not found');
        const submission = Array.isArray(subJson.data) ? subJson.data[0] : subJson.data;
        setSubmission(submission);
        setIsRejected(submission.status === 'rejected');
        // Fetch form schema
        const formRes = await fetch('/api/forms', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ table: 'forms', operation: 'read', data: { id: submission.form_id } }),
        });
        const formJson = await formRes.json();
        if (!formJson.success || !formJson.data) throw new Error(formJson.error || 'Form not found');
        setForm(Array.isArray(formJson.data) ? formJson.data[0] : formJson.data);
        // Fetch user profile
        const profileRes = await fetch('/api/auth/profile');
        const profileResult = await profileRes.json();
        setUserInfo(profileResult.profile || null);
        // Fetch user profiles for approver dropdown
        const [usersRes, profilesRes] = await Promise.all([
          fetch('/api/forms', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ table: 'users', operation: 'read', data: {} }),
          }),
          fetch('/api/forms', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ table: 'users_profiles', operation: 'read', data: {} }),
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
        setError(null);
      } catch (err: any) {
        setError(err.message || 'Failed to load data');
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, [submissionId, userId]);

  if (loading) return <div className="p-8">Loading...</div>;
  if (error) return <div className="p-8 text-red-500">{error}</div>;
  if (!form || !submission) return <div className="p-8 text-red-500">Form or submission not found.</div>;

  return (
    <div className="container mx-auto px-4 py-8">
      {isRejected && (
        <div className="mb-6 p-4 bg-yellow-100 border-l-4 border-yellow-500 text-yellow-800 rounded">
          <strong>Note:</strong> You are editing a <b>rejected</b> submission. A new submission will be created and linked to the previous one for audit purposes.
        </div>
      )}
      <FormEdit
        form={form}
        mode="user"
        submissionData={submission}
        userInfo={userInfo}
        userProfiles={userProfiles}
        isRejected={isRejected}
        previousSubmissionId={submission.id}
      />
    </div>
  );
} 