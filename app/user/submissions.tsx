import React, { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Eye } from 'lucide-react';

const statusColors: Record<string, string> = {
  approved: 'bg-green-100 text-green-800',
  pending: 'bg-yellow-100 text-yellow-800',
  rejected: 'bg-red-100 text-red-800',
};

export default function MySubmissionsPage() {
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [forms, setForms] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<any | null>(null);
  const [showModal, setShowModal] = useState(false);

  // Fetch current user ID
  const [userId, setUserId] = useState<string | null>(null);
  useEffect(() => {
    fetch('/api/auth/session-info')
      .then(res => res.json())
      .then(data => setUserId(data.user?.id || null));
  }, []);

  // Fetch submissions and forms
  useEffect(() => {
    if (!userId) return;
    setLoading(true);
    Promise.all([
      fetch('/api/forms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          table: 'forms_submissions',
          operation: 'read',
          data: { user_id: userId },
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
    ]).then(([subsRes, formsRes]) => {
      if (!subsRes.success) throw new Error(subsRes.error || 'Failed to fetch submissions');
      if (!formsRes.success) throw new Error(formsRes.error || 'Failed to fetch forms');
      setSubmissions(Array.isArray(subsRes.data) ? subsRes.data : [subsRes.data]);
      setForms(Array.isArray(formsRes.data) ? formsRes.data : [formsRes.data]);
      setError(null);
    }).catch(err => {
      setError(err.message || 'Failed to load data');
    }).finally(() => setLoading(false));
  }, [userId]);

  // Helper to get form title
  const getFormTitle = (formId: string) => {
    const form = forms.find((f: any) => f.id === formId);
    return form ? form.title : 'Unknown Form';
  };

  // Helper to format date
  const formatDate = (date: string) => new Date(date).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });

  // Modal content: readable summary
  const SubmissionModal = () => {
    if (!selected) return null;
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-40">
        <div className="bg-white rounded-lg shadow-lg max-w-lg w-full p-6 relative">
          <button className="absolute top-2 right-2 text-gray-500 hover:text-gray-800" onClick={() => setShowModal(false)}>&times;</button>
          <h2 className="text-lg font-bold mb-4">Submission Details</h2>
          <div className="space-y-4">
            <div>
              <span className="font-semibold">Form:</span> {getFormTitle(selected.form_id)}
            </div>
            <div>
              <span className="font-semibold">Status:</span> <span className={`inline-block px-2 py-1 rounded ${statusColors[selected.status] || 'bg-gray-100 text-gray-800'}`}>{selected.status?.charAt(0).toUpperCase() + selected.status?.slice(1)}</span>
            </div>
            <div>
              <span className="font-semibold">Submitted:</span> {formatDate(selected.created_at)}
            </div>
            {/* Non-Financial Data */}
            {selected.data_non_financial && (
              <div>
                <div className="font-semibold mb-1">Non-Financial Information</div>
                <pre className="bg-gray-50 p-2 rounded text-xs overflow-x-auto">{JSON.stringify(selected.data_non_financial, null, 2)}</pre>
              </div>
            )}
            {/* Financial Data */}
            {selected.data_financial && (
              <div>
                <div className="font-semibold mb-1">Financial Information</div>
                <pre className="bg-gray-50 p-2 rounded text-xs overflow-x-auto">{JSON.stringify(selected.data_financial, null, 2)}</pre>
              </div>
            )}
            {/* Documents */}
            {selected.data_document && (
              <div>
                <div className="font-semibold mb-1">Documents</div>
                <pre className="bg-gray-50 p-2 rounded text-xs overflow-x-auto">{JSON.stringify(selected.data_document, null, 2)}</pre>
              </div>
            )}
            {/* Approvers */}
            {selected.data_approver && (
              <div>
                <div className="font-semibold mb-1">Approvers</div>
                <pre className="bg-gray-50 p-2 rounded text-xs overflow-x-auto">{JSON.stringify(selected.data_approver, null, 2)}</pre>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold mb-6">My Submissions</h1>
      {error && <div className="text-red-500 mb-4">{error}</div>}
      {loading ? (
        <div className="flex items-center justify-center py-12"><span>Loading...</span></div>
      ) : (
        <div className="overflow-x-auto rounded-lg border">
          <table className="min-w-full bg-white">
            <thead>
              <tr>
                <th className="px-4 py-2 text-left">FORM</th>
                <th className="px-4 py-2 text-left">STATUS</th>
                <th className="px-4 py-2 text-left">DATE</th>
                <th className="px-4 py-2 text-left">ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {submissions.map((sub, idx) => (
                <tr key={sub.id} className="border-t">
                  <td className="px-4 py-2 font-medium">{getFormTitle(sub.form_id)}</td>
                  <td className="px-4 py-2">
                    <span className={`inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-semibold ${statusColors[sub.status] || 'bg-gray-100 text-gray-800'}`}>
                      {sub.status?.charAt(0).toUpperCase() + sub.status?.slice(1)}
                    </span>
                  </td>
                  <td className="px-4 py-2">{formatDate(sub.created_at)}</td>
                  <td className="px-4 py-2">
                    <Button size="icon" variant="ghost" onClick={() => { setSelected(sub); setShowModal(true); }}>
                      <Eye className="h-5 w-5 text-primary" />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {showModal && <SubmissionModal />}
    </div>
  );
} 