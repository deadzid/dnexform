"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { 
  CheckCircle, 
  XCircle, 
  Clock, 
  User, 
  Calendar, 
  Briefcase, 
  FileText, 
  DollarSign,
  MessageSquare,
  Check,
  X,
  Send
} from "lucide-react";
import SubmissionReview from '@/components/form-submit/SubmissionReview';

interface Comment {
  id: string;
  user: {
    name: string;
    position: string;
    avatar: string;
  };
  text: string;
  timestamp: string;
}

interface ServiceRequest {
  id: string;
  status: "pending" | "approved" | "rejected";
  title: string;
  requestor_name: string;
  requested_date: string;
  requestor_position: string;
  requestor_company: string;
  requestor_department: string;
  requestor_unit: string;
  project_service_name: string;
  service_type: string;
  project_background: string;
  project_goal: string;
  target_live_date: string;
  justification: string;
  order_contract_value: number;
  internal_cost: number;
  external_cost: number;
  gross_profit_margin: number;
  percentage: number;
  benefit_realization: string;
  owner_custodian_name: string;
  owner_custodian_position: string;
  approval_status: string;
  approval_remarks: string;
  approval_date_by: string;
  // Add other fields as needed
}

export default function ApproverRequestPage() {
  const params = useParams();
  const router = useRouter();
  const requestId = params.id as string;
  
  const [request, setRequest] = useState<any>(null);
  const [form, setForm] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState("");
  const [loading, setLoading] = useState(true);
  const [approvalLoading, setApprovalLoading] = useState(false);
  const [approvalRemarks, setApprovalRemarks] = useState("");
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  // Fetch all data for the request
  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        // 1. Fetch submission
        const subRes = await fetch("/api/forms", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ table: "forms_submissions", operation: "read", data: { id: requestId } }),
        });
        const subJson = await subRes.json();
        if (!subJson.success || !subJson.data) throw new Error(subJson.error || "Submission not found");
        const submission = subJson.data;
        setRequest(submission);
        // 2. Fetch form
        const formRes = await fetch("/api/forms", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ table: "forms", operation: "read", data: { id: submission.form_id } }),
        });
        const formJson = await formRes.json();
        setForm(formJson.data || {});
        // 3. Fetch user profile
        const profileRes = await fetch("/api/forms", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ table: "users_profiles", operation: "read", data: { user_id: submission.user_id } }),
        });
        const profileJson = await profileRes.json();
        setProfile(profileJson.data || {});
        setError("");
      } catch (err: any) {
        setError(err.message || "Failed to load request details");
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [requestId]);

  // Handle comment submission
  const handleCommentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim()) return;
    
    try {
      // In a real app, this would be an API call
      await new Promise(resolve => setTimeout(resolve, 500));
      
      const newCommentObj: Comment = {
        id: Date.now().toString(),
        user: {
          name: "You (Approver)",
          position: "Finance Approver",
          avatar: "/avatars/approver.jpg"
        },
        text: newComment,
        timestamp: new Date().toISOString()
      };
      
      setComments([...comments, newCommentObj]);
      setNewComment("");
      setSuccessMessage("Comment added successfully");
      
      setTimeout(() => {
        setSuccessMessage("");
      }, 3000);
    } catch (err) {
      console.error("Error adding comment:", err);
      setError("Failed to add comment");
    }
  };

  // Handle request approval/rejection
  const handleApproval = async (approve: boolean) => {
    setApprovalLoading(true);
    setError("");
    
    try {
      // In a real app, this would be an API call
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      if (request) {
        const updatedRequest: ServiceRequest = {
          ...request,
          status: approve ? "approved" : "rejected",
          approval_status: approve ? "approved" : "rejected",
          approval_remarks: approvalRemarks,
          approval_date_by: new Date().toISOString().split('T')[0]
        };
        
        setRequest(updatedRequest);
        setSuccessMessage(`Request ${approve ? 'approved' : 'rejected'} successfully`);
        
        // In a real app, you might redirect to a different page after approval
        setTimeout(() => {
          router.push('/approver/requests');
        }, 2000);
      }
    } catch (err) {
      console.error("Error processing approval:", err);
      setError(`Failed to ${approve ? 'approve' : 'reject'} the request`);
    } finally {
      setApprovalLoading(false);
    }
  };

  // Format currency
  const formatCurrency = (amount: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount || 0);
  // Format date
  const formatDate = (dateString: string) => dateString ? new Date(dateString).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) : '-';

  // Helper: Get financial fields
  const getFinancial = (data_financial: any) => {
    try {
      const fin = typeof data_financial === "string" ? JSON.parse(data_financial) : data_financial;
      if (!fin || typeof fin !== "object") return {};
      if (Array.isArray(fin.rows)) {
        // If using a table, sum up values or map as needed
        return fin.rows.reduce((acc: any, row: any) => {
          Object.keys(row).forEach(key => {
            acc[key] = (acc[key] || 0) + (Number(row[key]) || 0);
          });
          return acc;
        }, {});
      }
      return fin;
    } catch {
      return {};
    }
  };

  const refreshSubmission = async () => {
    setLoading(true);
    try {
      const subRes = await fetch("/api/forms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ table: "forms_submissions", operation: "read", data: { id: requestId } }),
      });
      const subJson = await subRes.json();
      if (!subJson.success || !subJson.data) throw new Error(subJson.error || "Submission not found");
      setRequest(subJson.data);
    } catch (err) {
      setError("Failed to refresh submission");
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="container mx-auto p-4 flex justify-center items-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-700 mx-auto mb-4"></div>
          <p>Loading request details...</p>
        </div>
      </div>
    );
  }

  if (!request || !form || !profile) {
    return (
      <div className="container mx-auto p-4">
        <div className="bg-red-50 border border-red-200 rounded-md p-4 text-center">
          <p className="text-red-700">Request not found or error loading request details.</p>
          <Link href="/approver/requests" className="mt-4 inline-block text-blue-600">
            Back to Requests
          </Link>
        </div>
      </div>
    );
  }

  // Extract financial info
  const financial = getFinancial(request.data_financial);

  return (
    <div className="container mx-auto p-4">
      <div className="mb-4">
        <Link href="/approver/requests" className="text-blue-600">
          &larr; Back to Requests
        </Link>
      </div>
      <div className="bg-white rounded-lg shadow-md overflow-hidden mb-6">
        <div className="p-6">
          <SubmissionReview submission={request} userProfiles={profile ? [profile] : []} onRefresh={refreshSubmission} />
        </div>
      </div>
      {/* Comments & Discussion (mockup) */}
      <div className="mb-6 bg-white rounded-lg shadow-md border overflow-hidden">
        <div className="p-6">
          <h3 className="text-lg font-medium mb-3 flex items-center border-b pb-2">
            <MessageSquare className="h-5 w-5 mr-2 text-blue-600" />
            Comments & Discussion
          </h3>
          {/* Mockup comments */}
          <div className="mb-4">
            <div className="flex items-start gap-3 mb-2">
              <div className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center font-bold text-primary">M</div>
              <div>
                <div className="font-semibold">Michael Chen <span className="text-xs text-gray-500 ml-2">Finance Director</span></div>
                <div className="text-sm text-gray-700">Please provide more details on the ROI calculation for this project.</div>
                <div className="text-xs text-gray-400 mt-1">11/16/2023, 9:30 AM</div>
              </div>
            </div>
            <div className="flex items-start gap-3 mb-2">
              <div className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center font-bold text-primary">J</div>
              <div>
                <div className="font-semibold">John Doe <span className="text-xs text-gray-500 ml-2">Project Manager</span></div>
                <div className="text-sm text-gray-700">ROI is estimated at 15% in the first year, increasing to 25% in years 2-3. Detailed breakdown attached in the supporting documents.</div>
                <div className="text-xs text-gray-400 mt-1">11/16/2023, 10:45 AM</div>
              </div>
            </div>
          </div>
          <form className="flex flex-col gap-2">
            <textarea className="border rounded p-2 text-sm" placeholder="Type your comment here..." rows={2}></textarea>
            <div className="flex justify-end">
              <button type="button" className="bg-primary text-white px-4 py-1 rounded flex items-center gap-1">
                <Send className="h-4 w-4" /> Send Comment
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
} 