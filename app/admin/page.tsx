"use client";
import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { 
  FileText, 
  PlusCircle, 
  BarChart, 
  Users, 
  ClipboardCheck, 
  AlertCircle, 
  Clock,
  Eye,
  Edit,
  Trash2
} from 'lucide-react';

interface Form {
  id: string;
  title: string;
  category: string;
  createdAt: string;
  status: 'active' | 'draft' | 'archived';
}

interface Submission {
  id: string;
  formId: string;
  formTitle: string;
  submittedBy: string;
  status: 'pending' | 'approved' | 'rejected';
  submittedAt: string;
}

/**
 * Admin Dashboard Page
 * Shows form management and submission analytics
 */
export default function AdminDashboard() {
  const [recentForms, setRecentForms] = useState<Form[]>([]);
  const [recentSubmissions, setRecentSubmissions] = useState<Submission[]>([]);
  const [stats, setStats] = useState({
    totalForms: 0,
    activeForms: 0,
    totalSubmissions: 0,
    pendingApprovals: 0,
    totalUsers: 0
  });
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // In a real app, fetch from the API
    // Simulating API call with timeout
    const timer = setTimeout(() => {
      setRecentForms([
        { id: '1', title: 'Leave Application', category: 'HR', createdAt: '2023-05-15T09:30:00Z', status: 'active' },
        { id: '2', title: 'Expense Claim', category: 'Finance', createdAt: '2023-05-20T14:45:00Z', status: 'active' },
        { id: '3', title: 'IT Access Request', category: 'MIS', createdAt: '2023-06-10T11:15:00Z', status: 'draft' },
        { id: '4', title: 'Equipment Request', category: 'Admin', createdAt: '2023-06-15T13:20:00Z', status: 'active' },
      ]);

      setRecentSubmissions([
        { id: '1', formId: '1', formTitle: 'Leave Application', submittedBy: 'John Doe', status: 'approved', submittedAt: '2023-06-15T09:30:00Z' },
        { id: '2', formId: '2', formTitle: 'Expense Claim', submittedBy: 'Jane Smith', status: 'pending', submittedAt: '2023-06-20T14:45:00Z' },
        { id: '3', formId: '1', formTitle: 'Leave Application', submittedBy: 'Mike Johnson', status: 'rejected', submittedAt: '2023-06-22T11:15:00Z' },
        { id: '4', formId: '4', formTitle: 'Equipment Request', submittedBy: 'Sarah Williams', status: 'pending', submittedAt: '2023-06-23T13:20:00Z' },
      ]);

      setStats({
        totalForms: 12,
        activeForms: 8,
        totalSubmissions: 45,
        pendingApprovals: 12,
        totalUsers: 24
      });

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
  const StatusBadge = ({ status, type }: { status: string, type: 'form' | 'submission' }) => {
    let color = '';
    let icon = null;

    if (type === 'form') {
      switch (status) {
        case 'active':
          color = 'bg-green-100 text-green-800';
          icon = <ClipboardCheck className="h-4 w-4 mr-1" />;
          break;
        case 'draft':
          color = 'bg-blue-100 text-blue-800';
          icon = <Edit className="h-4 w-4 mr-1" />;
          break;
        case 'archived':
          color = 'bg-gray-100 text-gray-800';
          icon = <Trash2 className="h-4 w-4 mr-1" />;
          break;
      }
    } else {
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
        <h1 className="text-3xl font-bold tracking-tight">Admin Dashboard</h1>
        <Link
          href="/admin/forms/create"
          className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-primary hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary"
        >
          <PlusCircle className="mr-2 h-4 w-4" />
          Create New Form
        </Link>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="rounded-lg border bg-card text-card-foreground shadow-sm">
          <div className="p-6 flex flex-col space-y-2">
            <div className="flex items-center space-x-2">
              <FileText className="h-5 w-5 text-muted-foreground" />
              <h3 className="text-2xl font-bold">{stats.totalForms}</h3>
            </div>
            <p className="text-muted-foreground">Total Forms</p>
          </div>
        </div>
        <div className="rounded-lg border bg-card text-card-foreground shadow-sm">
          <div className="p-6 flex flex-col space-y-2">
            <div className="flex items-center space-x-2">
              <ClipboardCheck className="h-5 w-5 text-muted-foreground" />
              <h3 className="text-2xl font-bold">{stats.activeForms}</h3>
            </div>
            <p className="text-muted-foreground">Active Forms</p>
          </div>
        </div>
        <div className="rounded-lg border bg-card text-card-foreground shadow-sm">
          <div className="p-6 flex flex-col space-y-2">
            <div className="flex items-center space-x-2">
              <BarChart className="h-5 w-5 text-muted-foreground" />
              <h3 className="text-2xl font-bold">{stats.totalSubmissions}</h3>
            </div>
            <p className="text-muted-foreground">Total Submissions</p>
          </div>
        </div>
        <div className="rounded-lg border bg-card text-card-foreground shadow-sm">
          <div className="p-6 flex flex-col space-y-2">
            <div className="flex items-center space-x-2">
              <Clock className="h-5 w-5 text-muted-foreground" />
              <h3 className="text-2xl font-bold">{stats.pendingApprovals}</h3>
            </div>
            <p className="text-muted-foreground">Pending Approvals</p>
          </div>
        </div>
        <div className="rounded-lg border bg-card text-card-foreground shadow-sm">
          <div className="p-6 flex flex-col space-y-2">
            <div className="flex items-center space-x-2">
              <Users className="h-5 w-5 text-muted-foreground" />
              <h3 className="text-2xl font-bold">{stats.totalUsers}</h3>
            </div>
            <p className="text-muted-foreground">Total Users</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Forms Table */}
        <div className="rounded-lg border bg-card text-card-foreground shadow-sm overflow-hidden">
          <div className="flex flex-col space-y-1.5 p-6 border-b">
            <h3 className="text-xl font-semibold">Recent Forms</h3>
          </div>
          <div className="p-0">
            <div className="relative overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="text-xs uppercase bg-muted">
                  <tr>
                    <th scope="col" className="px-6 py-3">Title</th>
                    <th scope="col" className="px-6 py-3">Category</th>
                    <th scope="col" className="px-6 py-3">Status</th>
                    <th scope="col" className="px-6 py-3">Created</th>
                    <th scope="col" className="px-6 py-3">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {recentForms.map((form) => (
                    <tr key={form.id} className="bg-white border-b dark:bg-gray-800 dark:border-gray-700">
                      <td className="px-6 py-4 font-medium">{form.title}</td>
                      <td className="px-6 py-4">{form.category}</td>
                      <td className="px-6 py-4">
                        <StatusBadge status={form.status} type="form" />
                      </td>
                      <td className="px-6 py-4">{formatDate(form.createdAt)}</td>
                      <td className="px-6 py-4">
                        <div className="flex space-x-2">
                          <Link href={`/admin/forms/${form.id}`} className="text-blue-600 hover:text-blue-900">
                            <Eye className="h-4 w-4" />
                          </Link>
                          <Link href={`/admin/forms/${form.id}/edit`} className="text-green-600 hover:text-green-900">
                            <Edit className="h-4 w-4" />
                          </Link>
                          <button className="text-red-600 hover:text-red-900">
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <div className="flex items-center p-4 border-t">
            <Link href="/admin/forms" className="text-primary hover:underline ml-auto">
              View all forms
            </Link>
          </div>
        </div>

        {/* Submissions Table */}
        <div className="rounded-lg border bg-card text-card-foreground shadow-sm overflow-hidden">
          <div className="flex flex-col space-y-1.5 p-6 border-b">
            <h3 className="text-xl font-semibold">Recent Submissions</h3>
          </div>
          <div className="p-0">
            <div className="relative overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="text-xs uppercase bg-muted">
                  <tr>
                    <th scope="col" className="px-6 py-3">Form</th>
                    <th scope="col" className="px-6 py-3">Submitted By</th>
                    <th scope="col" className="px-6 py-3">Status</th>
                    <th scope="col" className="px-6 py-3">Date</th>
                    <th scope="col" className="px-6 py-3">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {recentSubmissions.map((submission) => (
                    <tr key={submission.id} className="bg-white border-b dark:bg-gray-800 dark:border-gray-700">
                      <td className="px-6 py-4 font-medium">{submission.formTitle}</td>
                      <td className="px-6 py-4">{submission.submittedBy}</td>
                      <td className="px-6 py-4">
                        <StatusBadge status={submission.status} type="submission" />
                      </td>
                      <td className="px-6 py-4">{formatDate(submission.submittedAt)}</td>
                      <td className="px-6 py-4">
                        <Link href={`/admin/submissions/${submission.id}`} className="text-blue-600 hover:text-blue-900">
                          <Eye className="h-4 w-4" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <div className="flex items-center p-4 border-t">
            <Link href="/admin/submissions" className="text-primary hover:underline ml-auto">
              View all submissions
            </Link>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="rounded-lg border bg-card text-card-foreground shadow-sm overflow-hidden">
        <div className="flex flex-col space-y-1.5 p-6 border-b">
          <h3 className="text-xl font-semibold">Quick Actions</h3>
        </div>
        <div className="p-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Link 
            href="/admin/forms/create" 
            className="p-4 border rounded-md hover:bg-muted transition-colors flex flex-col items-center text-center"
          >
            <PlusCircle className="h-8 w-8 mb-2 text-primary" />
            <h4 className="font-medium">Create Form</h4>
            <p className="text-xs text-muted-foreground mt-1">Design a new form</p>
          </Link>
          
          <Link 
            href="/admin/users" 
            className="p-4 border rounded-md hover:bg-muted transition-colors flex flex-col items-center text-center"
          >
            <Users className="h-8 w-8 mb-2 text-primary" />
            <h4 className="font-medium">Manage Users</h4>
            <p className="text-xs text-muted-foreground mt-1">Add or edit user accounts</p>
          </Link>
          
          <Link 
            href="/admin/analytics" 
            className="p-4 border rounded-md hover:bg-muted transition-colors flex flex-col items-center text-center"
          >
            <BarChart className="h-8 w-8 mb-2 text-primary" />
            <h4 className="font-medium">View Analytics</h4>
            <p className="text-xs text-muted-foreground mt-1">See submission statistics</p>
          </Link>
          
          <Link 
            href="/admin/submissions?status=pending" 
            className="p-4 border rounded-md hover:bg-muted transition-colors flex flex-col items-center text-center"
          >
            <Clock className="h-8 w-8 mb-2 text-primary" />
            <h4 className="font-medium">Pending Approvals</h4>
            <p className="text-xs text-muted-foreground mt-1">Review submissions</p>
          </Link>
        </div>
      </div>
    </div>
  );
} 