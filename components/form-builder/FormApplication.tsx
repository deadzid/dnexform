import React, { useState, useMemo, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Info, Eye, CheckCircle, XCircle, Clock } from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Tabs, TabsContent } from "@/components/ui/tabs";
import SectionedFormRenderer from '@/components/form-builder/SectionedFormRenderer';
import FinancialTableBuilder from "@/components/form-builder/FinancialTableBuilder";
import DocumentRequirementsBuilder from "@/components/form-builder/DocumentRequirementsBuilder";
import { Dialog, DialogContent, DialogHeader as DialogHeaderUI, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import ApproverFlowBuilder from '@/components/form-builder/ApproverFlowBuilder';
import ApprovalStepsReactFlowVisualizer from '@/components/form-builder/ApprovalStepsReactFlowVisualizer';
import SimpleApprovalFlowBuilder from '@/components/form-builder/SimpleApprovalFlowBuilder';
import DocumentRender from '@/components/form-application/documentrender';
import { useRouter } from 'next/navigation';

export interface FormApplicationProps {
  form: any;
  mode: 'admin' | 'user';
  submissionData?: any;
  userInfo?: any;
  userProfiles?: any[];
  step?: number;
  setStep?: (step: number) => void;
  onSubmit?: () => void;
  onStepSave?: (stepIdx: number) => void;
  showPublishButton?: boolean;
  onPublish?: () => void;
  submissionLoading?: boolean;
  debugPayload?: any;
  debugResponse?: any;
  profileData?: any;
  profileLoading?: boolean;
  profileError?: string | null;
  showProfile?: boolean;
  setShowProfile?: (open: boolean) => void;
  handleOpenProfile?: () => void;
  handleApproverChange?: (stepIdx: number, approverIdx: number, userId: string) => void;
  adminEditMode?: boolean;
  setAdminEditMode?: (edit: boolean) => void;
  onApproverChange?: (flow: any) => void;
}

const FormApplication: React.FC<FormApplicationProps> = ({
  form,
  mode,
  userInfo = {},
  userProfiles = [],
}) => {
  const [internalStep, setInternalStep] = useState(0);
  const step = internalStep;
  const [internalShowProfile, setInternalShowProfile] = useState(false);
  const [submissionId, setSubmissionId] = useState<string | null>(null);
  const [nonFinancialInitial, setNonFinancialInitial] = useState<any>(typeof form.schema_non_financial === "string" ? JSON.parse(form.schema_non_financial) : form.schema_non_financial);
  const [nonFinancialToSave, setNonFinancialToSave] = useState<any>(null);
  const [financialData, setFinancialData] = useState<any>({});
  const [documentData, setDocumentData] = useState<any>([]);
  const [dataApprover, setDataApprover] = useState<any>([]);
  const [reviewData, setReviewData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [acceptInfo, setAcceptInfo] = useState(false);
  const [isCompleted, setIsCompleted] = useState(false);
  const [fileToView, setFileToView] = React.useState<any>(null);
  const router = useRouter();
  const [showIdleWarning, setShowIdleWarning] = useState(false);
  const idleTimeoutMs = 30 * 60 * 1000; // 30 minutes
  const warningTimeoutMs = 25 * 60 * 1000; // 25 minutes
  const idleTimer = useRef<NodeJS.Timeout | null>(null);
  const warningTimer = useRef<NodeJS.Timeout | null>(null);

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

  // Merge schema and values for document step
  const mergedDocumentData = useMemo(() => {
    const schemaDocs = Array.isArray(documentRequirements) ? documentRequirements : [];
    if (!Array.isArray(documentData) || documentData.length === 0) return schemaDocs;
    // Merge by name (or id if you have it)
    return schemaDocs.map(schemaDoc => {
      const match = documentData.find((d: any) => d.name === schemaDoc.name && !!d.name);
      return match ? { ...schemaDoc, ...match } : schemaDoc;
    }).concat(
      // Add any supporting docs that are in documentData but not in schema
      documentData.filter((d: any) => d.isSupporting && !schemaDocs.some((s: any) => s.name === d.name))
    );
  }, [documentRequirements, documentData]);

  // Steps: Non-financial, Financial, Documents, Approvers (if schema exists), Review, Success
  const hasApprovers = !!form?.schema_approver;
  const steps = [
    { label: "Non-Financial", key: "non_financial" },
    { label: "Financial", key: "financial" },
    { label: "Documents", key: "documents" },
    ...(hasApprovers ? [{ label: "Approvers", key: "approvers" }] : []),
    { label: "Review", key: "review" },
    { label: "Success", key: "success" },
  ];

  // Ref for SectionedFormRenderer
  const sectionedFormRef = useRef<any>(null);

  // Auto-logout logic
  const resetIdleTimer = () => {
    if (idleTimer.current) clearTimeout(idleTimer.current);
    if (warningTimer.current) clearTimeout(warningTimer.current);
    setShowIdleWarning(false);
    warningTimer.current = setTimeout(() => setShowIdleWarning(true), warningTimeoutMs);
    idleTimer.current = setTimeout(() => {
      setShowIdleWarning(false);
      // Clear session cookie and redirect to login
      document.cookie = 'session_token=; Max-Age=0; path=/;';
      router.push('/login');
    }, idleTimeoutMs);
  };

  React.useEffect(() => {
    resetIdleTimer();
    const events = ['mousemove', 'keydown', 'mousedown', 'touchstart'];
    events.forEach(event => window.addEventListener(event, resetIdleTimer));
    return () => {
      if (idleTimer.current) clearTimeout(idleTimer.current);
      if (warningTimer.current) clearTimeout(warningTimer.current);
      events.forEach(event => window.removeEventListener(event, resetIdleTimer));
    };
  }, []);

  // Save or update on each step
  const nextStep = async () => {
    setError(null);
    setIsLoading(true);
    try {
      // Get user id from session-info
      const sessionRes = await fetch("/api/auth/session-info");
      const sessionData = await sessionRes.json();
      if (!sessionData.success || !sessionData.user?.id) throw new Error("Session invalid or expired");
      const userId = sessionData.user.id;
      let payload: any = {
        form_id: form.id,
        user_id: userId,
        data_form: {
          name: form.title,
          version: form.version,
          category: form.category,
          created_at: form.created_at,
          updated_at: form.updated_at,
          status: form.status,
          description: form.description,
        },
      };
      let operation = "update";
      if (!submissionId) {
        // First step: create new submission
        if (step === 0) {
          payload.data_non_financial = nonFinancialInitial;
          payload.data_user = { ...userInfo, telegram: userInfo?.telegram || null };
        }
        if (step === 1) payload.data_financial = financialData;
        if (step === 2) payload.data_document = documentData;
        if (hasApprovers && step === 3) payload.data_approver = dataApprover;
        operation = "create";
        payload.status = "draft";
      } else {
        // Update only the relevant field
        payload.id = submissionId;
        if (step === 0) {
          payload.data_non_financial = nonFinancialInitial;
          payload.data_user = { ...userInfo, telegram: userInfo?.telegram || null };
        }
        if (step === 1) payload.data_financial = financialData;
        if (step === 2) payload.data_document = documentData;
        if (hasApprovers && step === 3) payload.data_approver = dataApprover;
      }
      // Defensive check: submissionId must be set for update/read
      if (operation !== "create" && !submissionId) {
        setError("Submission ID is missing. Please refresh and try again.");
        setIsLoading(false);
        return;
      }
      const response = await fetch("/api/forms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          table: "forms_submissions",
          operation,
          data: payload,
        }),
      });
      const result = await response.json();
      if (!result.success) throw new Error(result.error || "Failed to save step");
      if (!submissionId && result.data?.id) setSubmissionId(result.data.id);
      setInternalStep(step + 1);
    } catch (err: any) {
      setError(err.message || "Failed to save step");
    } finally {
      setIsLoading(false);
    }
  };

  // Fetch review data from DB
  const fetchReviewData = async () => {
    if (!submissionId) {
      setError("Submission ID is missing. Please refresh and try again.");
      return;
    }
    setIsLoading(true);
    try {
      const response = await fetch("/api/forms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          table: "forms_submissions",
          operation: "read",
          data: { id: submissionId },
        }),
      });
      const result = await response.json();
      if (result.success && result.data) setReviewData(result.data);
    } catch {}
    setIsLoading(false);
  };

  // Fetch review data when entering review step
  React.useEffect(() => {
    if (steps[step].key === "review") fetchReviewData();
    // eslint-disable-next-line
  }, [step]);

  // Final submit handler
  const handleFinalSubmit = async () => {
    setError(null);
    setIsLoading(true);
    try {
      if (!submissionId) throw new Error('No submission to submit.');
      const response = await fetch("/api/forms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          table: "forms_submissions",
          operation: "update",
          data: { id: submissionId, status: "submitted" },
        }),
      });
      const result = await response.json();
      if (!result.success) throw new Error(result.error || "Failed to submit form");
      setInternalStep(steps.length - 1); // Go to success step
    } catch (err: any) {
      setError(err.message || "Failed to submit form");
    } finally {
      setIsLoading(false);
    }
  };

  React.useEffect(() => {
    if (!submissionId) return;
    // Fetch the latest saved data for the current step
    const fetchStepData = async () => {
      if (!submissionId) {
        setError("Submission ID is missing. Please refresh and try again.");
        return;
      }
      setIsLoading(true);
      try {
        const response = await fetch("/api/forms", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            table: "forms_submissions",
            operation: "read",
            data: { id: submissionId },
          }),
        });
        const result = await response.json();
        if (result.success && result.data) {
          if (steps[step].key === "non_financial") {
            setNonFinancialInitial(result.data.data_non_financial || (typeof form.schema_non_financial === "string" ? JSON.parse(form.schema_non_financial) : form.schema_non_financial));
          } else if (steps[step].key === "financial") {
            setFinancialData(result.data.data_financial || {});
          } else if (steps[step].key === "documents") {
            setDocumentData(result.data.data_document || []);
          } else if (steps[step].key === "approvers") {
            setDataApprover(result.data.data_approver || []);
          }
        }
      } catch (err) {
        // Optionally handle error
      } finally {
        setIsLoading(false);
      }
    };
    fetchStepData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, submissionId]);

  // Add a new function to handle next step with schema
  const nextStepWithSchema = async (schema: any) => {
    setError(null);
    setIsLoading(true);
    try {
      // Get user id from session-info
      const sessionRes = await fetch("/api/auth/session-info");
      const sessionData = await sessionRes.json();
      if (!sessionData.success || !sessionData.user?.id) throw new Error("Session invalid or expired");
      const userId = sessionData.user.id;
      let payload: any = {
        form_id: form.id,
        user_id: userId,
        data_form: {
          name: form.title,
          version: form.version,
          category: form.category,
          created_at: form.created_at,
          updated_at: form.updated_at,
          status: form.status,
          description: form.description,
        },
      };
      let operation = "update";
      if (!submissionId) {
        // First step: create new submission
        payload.data_non_financial = schema;
        payload.data_user = { ...userInfo, telegram: userInfo?.telegram || null };
        operation = "create";
        payload.status = "draft";
      } else {
        // Update only the relevant field
        payload.id = submissionId;
        payload.data_non_financial = schema;
        payload.data_user = { ...userInfo, telegram: userInfo?.telegram || null };
      }
      const response = await fetch("/api/forms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          table: "forms_submissions",
          operation,
          data: payload,
        }),
      });
      const result = await response.json();
      if (!result.success) throw new Error(result.error || "Failed to save step");
      if (!submissionId && result.data?.id) setSubmissionId(result.data.id);
      // Update the parent state with the latest schema so it is used as initialValue when navigating back
      setNonFinancialInitial(schema);
      setInternalStep(step + 1);
    } catch (err: any) {
      setError(err.message || "Failed to save step");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Card className="bg-white dark:bg-card text-gray-900 dark:text-card-foreground">
      <CardHeader className="bg-muted dark:bg-muted text-primary-foreground rounded-t-xl">
        {/* Idle warning dialog */}
        {showIdleWarning && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-40">
            <div className="bg-white rounded shadow-lg p-8 max-w-sm w-full text-center">
              <h2 className="text-xl font-bold mb-4 text-red-600">You will be logged out soon</h2>
              <p className="mb-4">You have been inactive for a while. You will be logged out in 5 minutes unless you interact with the page.</p>
              <button
                className="bg-primary text-white px-4 py-2 rounded"
                onClick={() => { setShowIdleWarning(false); resetIdleTimer(); }}
              >
                Stay Logged In
              </button>
            </div>
          </div>
        )}
        {/* Themed, Lighter, Full-Width Header */}
        <div className="w-full bg-primary/10 dark:bg-card rounded-t-xl" style={{ borderTopLeftRadius: 0, borderTopRightRadius: 0, padding: '1.25rem 2rem', display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
          <span className="text-xl font-bold text-primary" style={{ lineHeight: 1 }}>{form.title}</span>
          <div className="flex flex-col items-end gap-1 text-xs">
            <span className="px-2 py-0.5 rounded bg-red-100 dark:bg-red-900 text-red-600 dark:text-red-300 font-medium mb-1">{form.category || 'Uncategorized'}</span>
            <span className="text-gray-700 dark:text-gray-300">Version: {form.version || '1.0'}</span>
            <span className="text-gray-700 dark:text-gray-300">Status: {form.status ? form.status.charAt(0).toUpperCase() + form.status.slice(1) : 'Draft'}</span>
            <span className="text-gray-700 dark:text-gray-300">Published: {form.created_at ? new Date(form.created_at).toLocaleDateString() : '-'}</span>
          </div>
        </div>
        {/* User Profile Card below form title */}
        <div className="bg-gray-50 dark:bg-muted border rounded p-4 w-full grid grid-cols-3 gap-4 items-center mb-4">
          {/* Photo/avatar */}
          <div className="flex flex-col items-center justify-center">
            <div className="w-20 h-20 rounded-full bg-gray-200 dark:bg-card flex items-center justify-center text-3xl font-bold text-primary">
              {userInfo?.photo_image ? (
                <img src={userInfo.photo_image} alt="Avatar" className="w-20 h-20 rounded-full object-cover" />
              ) : (
                ((userInfo?.full_name || userInfo?.first_name || userInfo?.email || "?")
                  .split(" ")
                  .map((n: string) => n[0])
                  .join("")
                  .toUpperCase())
              )}
            </div>
          </div>
          {/* Column 2: name, designation, company */}
          <div className="flex flex-col gap-1">
            <div className="font-semibold text-lg text-gray-900 dark:text-card-foreground">{userInfo?.fullName || userInfo?.full_name || userInfo?.email}</div>
            <div className="text-sm text-gray-500 dark:text-gray-300">{userInfo?.designation}</div>
            <div className="text-sm text-gray-500 dark:text-gray-300">{userInfo?.company}</div>
          </div>
          {/* Column 3: department, unit, phone, address */}
          <div className="flex flex-col gap-1">
            <div className="text-sm text-gray-500 dark:text-gray-300">{userInfo?.department}</div>
            <div className="text-sm text-gray-500 dark:text-gray-300">{userInfo?.unit}</div>
            <div className="text-sm text-gray-500 dark:text-gray-300">{userInfo?.phone}</div>
            <div className="text-sm text-gray-500 dark:text-gray-300">{userInfo?.address}</div>
          </div>
        </div>
      </CardHeader>
      <CardContent className="bg-white dark:bg-card text-gray-900 dark:text-card-foreground">
        <Dialog open={internalShowProfile} onOpenChange={setInternalShowProfile}>
          <DialogContent className="max-w-lg">
            <DialogHeaderUI>
              <DialogTitle>Applicant Profile</DialogTitle>
            </DialogHeaderUI>
            {userInfo ? (
                  <div className="grid grid-cols-[auto_1fr] gap-6 items-center p-2 min-w-[320px]">
                    {/* Avatar */}
                    <div className="flex flex-col items-center">
                      <div className="w-16 h-16 rounded-full bg-gray-200 flex items-center justify-center text-2xl font-bold text-primary">
                    {userInfo.photo_image ? (
                      <img src={userInfo.photo_image} alt="Avatar" className="w-16 h-16 rounded-full object-cover" />
                        ) : (
                      (userInfo.full_name || userInfo.first_name || userInfo.email || "?")
                            .split(" ")
                            .map((n: string) => n[0])
                            .join("")
                            .toUpperCase()
                        )}
                      </div>
                    </div>
                    {/* Info */}
                    <div className="flex flex-col gap-1">
                  <div className="text-lg font-semibold text-primary mb-0.5">{userInfo.full_name || userInfo.first_name || userInfo.email}</div>
                  {userInfo.designation && <div className="text-sm text-gray-500 mb-1">{userInfo.designation}</div>}
                      <div className="flex flex-col gap-0.5 text-xs">
                    {userInfo.company && <div className="flex items-center gap-1"><span role="img" aria-label="company">🏢</span> {userInfo.company}</div>}
                    {userInfo.department && <div className="flex items-center gap-1"><span role="img" aria-label="department">📁</span> {userInfo.department}</div>}
                    {userInfo.unit && <div className="flex items-center gap-1"><span role="img" aria-label="unit">🗂️</span> {userInfo.unit}</div>}
                      </div>
                      <div className="flex flex-col gap-0.5 text-xs mt-1">
                    {userInfo.email && <div className="flex items-center gap-1"><span role="img" aria-label="email">✉️</span> {userInfo.email}</div>}
                    {userInfo.phone && <div className="flex items-center gap-1"><span role="img" aria-label="phone">📞</span> {userInfo.phone}</div>}
                    {userInfo.address && <div className="flex items-center gap-1"><span role="img" aria-label="address">🏠</span> {userInfo.address}</div>}
                      </div>
                    </div>
                  </div>
            ) : (
              <div className="p-8 text-gray-500 text-center">No profile data found.</div>
            )}
            <div className="mt-4 flex justify-end">
              <Button variant="outline" onClick={() => setInternalShowProfile(false)}>Close</Button>
            </div>
          </DialogContent>
        </Dialog>
        {/* Progress Stepper */}
        <div className="w-full flex flex-col items-center mb-8">
          <div className="flex items-center w-full max-w-xl mx-auto">
            {steps.map((s, idx) => (
              <React.Fragment key={s.key}>
                <button
                  type="button"
                  className={`flex flex-col items-center focus:outline-none ${idx < step ? 'cursor-pointer' : idx === step ? 'cursor-default' : 'cursor-pointer'}`}
                  onClick={() => idx <= step && setInternalStep(idx)}
                  disabled={idx > step}
                >
                  <div className={`rounded-full w-8 h-8 flex items-center justify-center text-base font-bold border-2 transition-colors duration-200
                    ${idx < step ? 'bg-primary text-white border-primary' : idx === step ? 'bg-white text-primary border-primary' : 'bg-gray-200 text-gray-400 border-gray-300'}`}
                  >
                    {idx + 1}
                  </div>
                  <span className={`mt-2 text-xs font-medium ${idx === step ? 'text-primary' : 'text-gray-500'}`}>{s.label}</span>
                </button>
                {idx < steps.length - 1 && (
                  <div className={`flex-1 h-1 mx-2 transition-colors duration-200
                    ${idx < step ? 'bg-primary' : 'bg-gray-200'}`}
                  />
                )}
              </React.Fragment>
            ))}
          </div>
        </div>
        <Tabs value={steps[step].key} onValueChange={key => setInternalStep(steps.findIndex(s => s.key === key))} className="w-full">
          <TabsContent value="non_financial">
            <SectionedFormRenderer
              ref={sectionedFormRef}
              schemaNonFinancial={typeof form.schema_non_financial === "string" ? JSON.parse(form.schema_non_financial) : form.schema_non_financial}
              initialValue={nonFinancialInitial}
              readOnly={false}
            />
          </TabsContent>
          <TabsContent value="financial">
            <FinancialTableBuilder
              value={financialData}
              schema={typeof form.schema_financial === "string" ? JSON.parse(form.schema_financial) : form.schema_financial}
              onChange={setFinancialData}
              readOnly={false}
            />
          </TabsContent>
          <TabsContent value="documents">
            <DocumentRender
              schema={documentRequirements}
              value={documentData}
              onChange={setDocumentData}
            />
          </TabsContent>
          {hasApprovers && (
            <TabsContent value="approvers">
              <div className="space-y-6">
                <h2 className="text-xl font-semibold">Approvers</h2>
                <SimpleApprovalFlowBuilder
                  value={dataApprover}
                  onChange={setDataApprover}
                  hideTabs={true}
                  userProfiles={userProfiles}
                />
              </div>
            </TabsContent>
          )}
          <TabsContent value="review">
            <div className="space-y-6">
              <h2 className="text-xl font-semibold">Review and Submit</h2>
              {isLoading ? (
                <div className="p-4 text-center text-muted-foreground">Loading submission data...</div>
              ) : reviewData ? (
                <div className="space-y-6">
                  {/* Non-Financial Data Summary */}
                  <div className="border rounded-md overflow-hidden bg-card dark:bg-card text-card-foreground">
                    <div className="bg-muted dark:bg-muted px-4 py-2 flex items-center">
                      <span className="font-medium">Non-Financial Information</span>
                    </div>
                    <div className="p-4 text-sm text-card-foreground">
                      {(reviewData.data_non_financial?.sections || []).map((section: any, sIdx: number) => (
                        <div key={section.title || sIdx} className="mb-6 border-l-4 border-primary bg-card dark:bg-card rounded">
                          <div className="px-4 py-2 border-b bg-muted dark:bg-muted font-semibold text-primary">{section.title}</div>
                          <div className="p-4 grid gap-4 grid-cols-4">
                            {(section.fields || []).map((field: any, idx: number) => {
                              const colSpan = Math.min(Math.max(field.colSpan || 1, 1), 4);
                              const colSpanClass = {
                                1: "col-span-1",
                                2: "col-span-2",
                                3: "col-span-3",
                                4: "col-span-4"
                              }[colSpan] || "col-span-1";
                              const value = field.value ?? '';
                              return (
                                <div key={field.id || idx} className={colSpanClass}>
                                  <label className="block text-sm font-medium mb-1">{field.label}</label>
                                  <div className="text-sm text-card-foreground min-h-[1.5em]">
                                    {value !== '' && value !== undefined && value !== null
                                      ? (typeof value === 'boolean' ? (value ? 'Yes' : 'No') : value)
                                      : <span className="text-muted-foreground">(empty)</span>
                                    }
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                  {/* Financial Data Summary */}
                  <div className="border rounded-md overflow-hidden bg-card dark:bg-card text-card-foreground">
                    <div className="bg-muted dark:bg-muted px-4 py-2 flex items-center">
                      <span className="font-medium">Financial Information</span>
                    </div>
                    <div className="p-4 text-sm text-card-foreground">
                      <FinancialTableBuilder
                        value={reviewData.data_financial}
                        readOnly
                      />
                    </div>
                  </div>
                  {/* Documents Summary */}
                  <div className="border rounded-md overflow-hidden bg-card dark:bg-card text-card-foreground">
                    <div className="bg-muted dark:bg-muted px-4 py-2 flex items-center">
                      <span className="font-medium">Documents</span>
                    </div>
                    <div className="p-4 text-sm text-card-foreground">
                      <table className="w-full text-sm bg-card dark:bg-card">
                        <thead className="bg-muted dark:bg-muted text-card-foreground">
                          <tr>
                            <th className="p-2 text-left font-semibold">Document Name</th>
                            <th className="p-2 text-left font-semibold">File Name</th>
                            <th className="p-2 text-left font-semibold">Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {(Array.isArray(reviewData.data_document) ? reviewData.data_document : []).map((doc: any, idx: number) => (
                            <tr key={doc.id || doc.name || idx} className="border-b bg-card dark:bg-card text-card-foreground">
                              <td className="p-2 font-medium">{doc.name}</td>
                              <td className="p-2">{doc.originalFilename || doc.file?.name || 'No file selected'}</td>
                              <td className="p-2">
                                {doc.publicUrl ? (
                                  <button
                                    className="text-primary hover:underline"
                                    onClick={() => setFileToView(doc)}
                                    title="View file"
                                  >
                                    <Eye className="inline w-5 h-5" />
                                  </button>
                                ) : (
                                  <span className="text-muted-foreground">-</span>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                      <Dialog open={!!fileToView} onOpenChange={open => !open && setFileToView(null)}>
                        <DialogContent className="w-full max-w-5xl h-[90vh] flex flex-col">
                          <div className="flex-1 overflow-auto">
                            {fileToView?.publicUrl ? (
                              fileToView.publicUrl.endsWith('.pdf') ? (
                                <iframe
                                  src={fileToView.publicUrl}
                                  title={fileToView.originalFilename}
                                  className="w-full h-[80vh] border-none"
                                />
                              ) : fileToView.publicUrl.match(/\.(jpg|jpeg|png|gif)$/i) ? (
                                <img
                                  src={fileToView.publicUrl}
                                  alt={fileToView.originalFilename}
                                  className="max-w-full max-h-[80vh] mx-auto"
                                />
                              ) : (
                                <a href={fileToView.publicUrl} target="_blank" rel="noopener noreferrer" className="text-primary underline">
                                  Download file
                                </a>
                              )
                            ) : (
                              <div className="text-center text-muted-foreground p-8">No file to preview.</div>
                            )}
                          </div>
                        </DialogContent>
                      </Dialog>
                    </div>
                  </div>
                  {/* Approvers Summary */}
                  {hasApprovers && (
                    <div className="rounded-lg border bg-card dark:bg-card p-4">
                      <div className="bg-muted px-4 py-2 flex items-center rounded-t-md border border-b-0">
                        <span className="font-medium">Approvers</span>
                      </div>
                      <div className="space-y-6 mt-2">
                        {(Array.isArray(reviewData.data_approver) ? reviewData.data_approver : []).map((step: any, stepIdx: number) => (
                          <div key={step.step || stepIdx} className="border rounded-md bg-card dark:bg-card shadow-sm mx-auto max-w-6xl">
                            <div className="px-4 py-2 border-b flex items-center justify-between bg-muted dark:bg-muted rounded-t-md">
                              <span className="font-semibold text-primary">Step {step.step}</span>
                              {step.step_status && <span className="text-xs text-muted-foreground">Status: {step.step_status}</span>}
                            </div>
                            <div className="p-4">
                              <table className="w-full text-xs bg-card dark:bg-card">
                                <thead className="bg-muted dark:bg-muted text-card-foreground">
                                  <tr>
                                    <th className="text-left p-2 font-semibold">Name</th>
                                    <th className="text-left p-2 font-semibold">Email</th>
                                    <th className="text-left p-2 font-semibold">Designation</th>
                                    <th className="text-left p-2 font-semibold">Approval Status</th>
                                    <th className="text-left p-2 font-semibold">Stage</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {step.approvers.map((a: any, aIdx: number) => (
                                    <tr key={a.id || aIdx} className="border-b bg-card dark:bg-card text-card-foreground">
                                      <td className="p-2">{a.name || '-'}</td>
                                      <td className="p-2">{a.email || '-'}</td>
                                      <td className="p-2">{a.designation || '-'}</td>
                                      <td className="p-2">{a.approval_status || '-'}</td>
                                      <td className="p-2">{a.approval_stage || '-'}</td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  {/* Accept Info Checkbox */}
                  <div className="flex items-center mt-6">
                    <input
                      type="checkbox"
                      id="acceptInfo"
                      checked={acceptInfo}
                      onChange={e => setAcceptInfo(e.target.checked)}
                      className="mr-2"
                    />
                    <label htmlFor="acceptInfo" className="text-sm">
                      I confirm that the information provided is true and correct.
                    </label>
                  </div>
                </div>
              ) : (
                <div className="p-4 text-center text-muted-foreground">No data found.</div>
              )}
            </div>
          </TabsContent>
        </Tabs>
        {steps[step].key !== 'success' && (
          <div className="flex justify-between items-center mt-8">
          <Button
            variant="outline"
              onClick={() => setInternalStep(Math.max(0, step - 1))}
              disabled={step === 0 || isLoading}
          >
            Back
          </Button>
            {step < steps.length - 2 ? (
            <Button
              variant="default"
                onClick={() => {
                  if (steps[step].key === 'non_financial') {
                    if (sectionedFormRef.current && sectionedFormRef.current.getSchema) {
                      const schema = sectionedFormRef.current.getSchema();
                      nextStepWithSchema(schema);
                    }
                  } else {
                    nextStep();
                  }
                }}
                disabled={isLoading}
            >
              Next
            </Button>
            ) : (
            <Button
                variant="default"
                onClick={handleFinalSubmit}
                disabled={isLoading || !acceptInfo}
              >
                Submit
            </Button>
            )}
          </div>
        )}
        {steps[step].key === 'success' && (
          <div className="space-y-6 text-center py-16">
            <div className="w-20 h-20 bg-green-100 dark:bg-green-900 rounded-full flex items-center justify-center mx-auto animate-bounce">
              <svg className="h-10 w-10 text-green-600 dark:text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
            </div>
            <h2 className="text-2xl font-bold text-green-700 dark:text-green-400">Submission Successful!</h2>
            <div className="p-4 bg-green-50 dark:bg-green-950 border border-green-200 dark:border-green-700 rounded-md">
              <p className="text-green-700 dark:text-green-300">Your form has been submitted successfully.</p>
            </div>
            <div className="flex flex-col gap-4">
              <a href="/user/forms" className="text-green-700 dark:text-green-300 underline">Go to My Forms</a>
          </div>
          </div>
        )}
        {error && <div className="text-red-500 mt-4">{error}</div>}
      </CardContent>
    </Card>
  );
};

export default FormApplication; 