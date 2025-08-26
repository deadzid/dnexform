'use client';
import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import SectionedFormBuilder from '@/components/form-builder/SectionedFormBuilder';
import FinancialTableBuilder from '@/components/form-builder/FinancialTableBuilder';
import { CheckCircle, Clock } from 'lucide-react';
import SubmissionReview from '@/components/form-submit/SubmissionReview';

const statusColors: Record<string, string> = {
  approved: 'bg-green-100 text-green-800',
  pending: 'bg-yellow-100 text-yellow-800',
  rejected: 'bg-red-100 text-red-800',
};

function ApproversSection({ approvers }: { approvers: any }) {
  if (!approvers) return null;
  const approverList = Array.isArray(approvers) ? approvers : [approvers];
  return (
    <ul className="space-y-3">
      {approverList.map((appr, idx) => {
        const isApproved = appr.status === 'approved';
        return (
          <li key={idx} className="flex items-center gap-3">
            {isApproved ? (
              <CheckCircle className="w-5 h-5 text-green-600" />
            ) : (
              <Clock className="w-5 h-5 text-gray-400" />
            )}
            <div className="flex flex-col">
              <span className="font-medium">{appr.userName || appr.role || 'Approver'}</span>
              <span className={`text-xs ${isApproved ? 'text-green-700' : 'text-gray-500'}`}>
                {isApproved ? 'Approved' : 'Pending approval'}
                {isApproved && appr.date_approved && (
                  <span className="ml-2 text-gray-400">{new Date(appr.date_approved).toLocaleString()}</span>
                )}
              </span>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function DocumentsSection({ documents }: { documents: any }) {
  if (!documents) return null;
  const docList = Array.isArray(documents) ? documents : [documents];
  return (
    <ul className="space-y-2">
      {docList.map((doc, idx) => (
        <li key={idx} className="flex items-center gap-2">
          <span className="font-medium">{doc.name || doc.fileName || `Document ${idx + 1}`}</span>
          {doc.url && (
            <a href={doc.url} target="_blank" rel="noopener noreferrer" className="text-blue-600 underline text-xs">View</a>
          )}
        </li>
      ))}
    </ul>
  );
}

export default function SubmissionDetailPage() {
  const params = useParams();
  const id = params?.id as string;
  const [submission, setSubmission] = useState<any>(null);
  const [form, setForm] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/auth/session-info')
      .then(res => res.json())
      .then(data => setUserId(data.user?.id || null));
  }, []);

  useEffect(() => {
    if (!id || !userId) return;
    setLoading(true);
    Promise.all([
      fetch('/api/forms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          table: 'forms_submissions',
          operation: 'read',
          data: { id, user_id: userId },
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
    ])
      .then(([subRes, formsRes]) => {
        if (!subRes.success) throw new Error(subRes.error || 'Failed to fetch submission');
        if (!formsRes.success) throw new Error(formsRes.error || 'Failed to fetch forms');
        setSubmission(Array.isArray(subRes.data) ? subRes.data[0] : subRes.data);
        const formData = Array.isArray(formsRes.data) ? formsRes.data : [formsRes.data];
        setForm(formData.find((f: any) => f.id === (Array.isArray(subRes.data) ? subRes.data[0]?.form_id : subRes.data.form_id)));
        setError(null);
      })
      .catch(err => setError(err.message || 'Failed to load data'))
      .finally(() => setLoading(false));
  }, [id]);

  const formatDate = (date: string) => new Date(date).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });

  if (loading) return <div className="p-8">Loading...</div>;
  if (error) return <div className="p-8 text-red-500">{error}</div>;
  if (!submission) return <div className="p-8">Submission not found.</div>;

  return (
    <div className="container mx-auto px-4 py-8 max-w-full">
      <div className="mb-6 flex items-center justify-between">
        <Link href="/user/submissions">
          <Button variant="outline">Back to Submissions</Button>
        </Link>
      </div>
      <SubmissionReview submission={submission} />
    </div>
  );
} 