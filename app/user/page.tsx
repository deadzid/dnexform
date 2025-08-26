"use client";
import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { FileText, ClipboardCheck, AlertCircle, Clock } from 'lucide-react';

interface Form {
  id: string;
  title: string;
  category: string;
  description?: string;
}

interface Submission {
  id: string;
  formId: string;
  formTitle: string;
  status: 'pending' | 'approved' | 'rejected';
  submittedAt: string;
}

/**
 * Main user dashboard page.
 * Shows recent form submissions and available forms by category.
 */
export default function UserDashboard() {
  const [recentForms, setRecentForms] = useState<Form[]>([]);
  const [recentSubmissions, setRecentSubmissions] = useState<Submission[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [userName, setUserName] = useState('User');

  useEffect(() => {
    // In a real app, this would fetch from the API
    // Simulating API call with timeout
    const timer = setTimeout(() => {
      setRecentForms([
        { id: '1', title: 'Leave Application', category: 'HR', description: 'Request time off work' },
        { id: '2', title: 'Expense Claim', category: 'Finance', description: 'Submit expenses for reimbursement' },
        { id: '3', title: 'IT Access Request', category: 'MIS', description: 'Request access to systems' },
      ]);

      setRecentSubmissions([
        { id: '1', formId: '1', formTitle: 'Leave Application', status: 'approved', submittedAt: '2023-05-15T09:30:00Z' },
        { id: '2', formId: '2', formTitle: 'Expense Claim', status: 'pending', submittedAt: '2023-05-20T14:45:00Z' },
        { id: '3', formId: '3', formTitle: 'IT Access Request', status: 'rejected', submittedAt: '2023-05-10T11:15:00Z' },
      ]);

      setIsLoading(false);
    }, 500);

    return () => clearTimeout(timer);
  }, []);

  // Helper to format date
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
  };

  // Status badge component
  const StatusBadge = ({ status }: { status: Submission['status'] }) => {
    let color = '';
    let icon = null;

    switch (status) {
      case 'approved':
        color = 'bg-green-100 text-green-800';
        icon = <ClipboardCheck className="h-4 w-4 mr-1" />;
        break;
      case 'rejected':
        color = 'bg-red-100 text-red-800';
        icon = <AlertCircle className="h-4 w-4 mr-1" />;
        break;
      case 'pending':
      default:
        color = 'bg-yellow-100 text-yellow-800';
        icon = <Clock className="h-4 w-4 mr-1" />;
        break;
    }

    return (
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${color}`}>
        {icon}
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </span>
    );
  };

  if (isLoading) {
    return <div className="flex justify-center items-center h-64">Loading...</div>;
  }

  return (
    <div className="space-y-8">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
        <Link
          href="/user/forms"
          className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-primary hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary"
        >
          <FileText className="mr-2 h-4 w-4" />
          Start New Form
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        <div className="rounded-lg border bg-card text-card-foreground shadow-sm">
          <div className="p-6 flex flex-col space-y-2">
            <h3 className="text-2xl font-bold">{recentSubmissions.length}</h3>
            <p className="text-muted-foreground">Total Submissions</p>
          </div>
        </div>
        <div className="rounded-lg border bg-card text-card-foreground shadow-sm">
          <div className="p-6 flex flex-col space-y-2">
            <h3 className="text-2xl font-bold">
              {recentSubmissions.filter(s => s.status === 'pending').length}
            </h3>
            <p className="text-muted-foreground">Pending Approvals</p>
          </div>
        </div>
        <div className="rounded-lg border bg-card text-card-foreground shadow-sm">
          <div className="p-6 flex flex-col space-y-2">
            <h3 className="text-2xl font-bold">
              {recentSubmissions.filter(s => s.status === 'approved').length}
            </h3>
            <p className="text-muted-foreground">Approved Forms</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {/* Recent Submissions */}
        <div className="rounded-lg border bg-card text-card-foreground shadow-sm overflow-hidden">
          <div className="flex flex-col space-y-1.5 p-6 border-b">
            <h3 className="text-xl font-semibold">Recent Submissions</h3>
          </div>
          <div className="p-0">
            {recentSubmissions.length === 0 ? (
              <div className="p-6 text-center text-muted-foreground">
                No submissions yet
              </div>
            ) : (
              <div className="divide-y">
                {recentSubmissions.map((submission) => (
                  <div key={submission.id} className="p-4 flex items-center justify-between">
                    <div>
                      <h4 className="font-medium">{submission.formTitle}</h4>
                      <p className="text-sm text-muted-foreground">
                        Submitted on {formatDate(submission.submittedAt)}
                      </p>
                    </div>
                    <StatusBadge status={submission.status} />
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="flex items-center p-4 border-t">
            <Link href="/user/submissions" className="text-primary hover:underline ml-auto">
              View all submissions
            </Link>
          </div>
        </div>

        {/* Available Forms */}
        <div className="rounded-lg border bg-card text-card-foreground shadow-sm overflow-hidden">
          <div className="flex flex-col space-y-1.5 p-6 border-b">
            <h3 className="text-xl font-semibold">Popular Forms</h3>
          </div>
          <div className="p-0">
            {recentForms.length === 0 ? (
              <div className="p-6 text-center text-muted-foreground">
                No forms available
              </div>
            ) : (
              <div className="divide-y">
                {recentForms.map((form) => (
                  <div key={form.id} className="p-4">
                    <div className="flex items-center justify-between">
                      <h4 className="font-medium">{form.title}</h4>
                      <span className="text-xs bg-muted px-2 py-1 rounded">
                        {form.category}
                      </span>
                    </div>
                    {form.description && (
                      <p className="text-sm text-muted-foreground mt-1">
                        {form.description}
                      </p>
                    )}
                    <div className="mt-2">
                      <Link 
                        href={`/user/forms/${form.id}`}
                        className="text-sm text-primary hover:underline"
                      >
                        Start form →
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="flex items-center p-4 border-t">
            <Link href="/user/forms" className="text-primary hover:underline ml-auto">
              Browse all forms
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
} 