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

export interface FormEditProps {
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
  isRejected?: boolean;
  previousSubmissionId?: string;
}

const FormEdit: React.FC<FormEditProps> = ({
  form,
  mode,
  submissionData,
  userInfo = {},
  userProfiles = [],
  isRejected = false,
  previousSubmissionId,
}) => {
  const [internalStep, setInternalStep] = useState(0);
  const step = internalStep;
  const [internalShowProfile, setInternalShowProfile] = useState(false);
  const [currentSubmissionId, setCurrentSubmissionId] = useState<string | null>(submissionData?.id || null);
  const [nonFinancialInitial, setNonFinancialInitial] = useState<any>(
    submissionData?.data_non_financial || (typeof form.schema_non_financial === "string" ? JSON.parse(form.schema_non_financial) : form.schema_non_financial)
  );
  const [financialData, setFinancialData] = useState<any>(submissionData?.data_financial || {});
  const [documentData, setDocumentData] = useState<any>(submissionData?.data_document || []);
  const [dataApprover, setDataApprover] = useState<any>(submissionData?.data_approver || []);
  const [reviewData, setReviewData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [acceptInfo, setAcceptInfo] = useState(false);
  const [isCompleted, setIsCompleted] = useState(false);
  const [fileToView, setFileToView] = React.useState<any>(null);

  // Prefill all state from submissionData when it changes
  React.useEffect(() => {
    if (submissionData) {
      setCurrentSubmissionId(submissionData.id || null);
      setNonFinancialInitial(submissionData.data_non_financial || (typeof form.schema_non_financial === "string" ? JSON.parse(form.schema_non_financial) : form.schema_non_financial));
      setFinancialData(submissionData.data_financial || {});
      setDocumentData(submissionData.data_document || []);
      setDataApprover(submissionData.data_approver || []);
    }
  }, [submissionData, form]);

  // Fetch review data when entering review step
  React.useEffect(() => {
    if (form && steps[step] && steps[step].key === "review") fetchReviewData();
    // eslint-disable-next-line
  }, [step, form]);

  // Final submit handler
  const handleFinalSubmit = async () => {
    setError(null);
    setIsLoading(true);
    try {
      if (!currentSubmissionId) throw new Error('No submission to submit.');
      const response = await fetch("/api/forms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          table: "forms_submissions",
          operation: "update",
          data: { id: currentSubmissionId, status: "submitted" },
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

  // Fetch review data from DB
  const fetchReviewData = async () => {
    if (!currentSubmissionId) {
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
          data: { id: currentSubmissionId },
        }),
      });
      const result = await response.json();
      if (result.success && result.data) setReviewData(result.data);
    } catch {}
    setIsLoading(false);
  };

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
      // Step 1 logic: create new row if rejected, update if not
      if (step === 0) {
        let prevHistory: string[] = [];
        if (isRejected) {
          if (submissionData?.reject_history && Array.isArray(submissionData.reject_history)) {
            prevHistory = [...submissionData.reject_history];
          }
          if (previousSubmissionId) {
            prevHistory.push(previousSubmissionId);
          }
          payload.reject_history = prevHistory;
          // Copy all data_* fields from rejected submission for full prefill
          payload.data_non_financial = nonFinancialInitial;
          payload.data_user = userInfo;
          payload.data_financial = submissionData?.data_financial || {};
          payload.data_document = submissionData?.data_document || [];
          payload.data_approver = submissionData?.data_approver || [];
          payload.status = "draft";
          operation = "create";
        } else {
          payload.id = currentSubmissionId;
          payload.data_non_financial = nonFinancialInitial;
          payload.data_user = userInfo;
          operation = currentSubmissionId ? "update" : "create";
          payload.status = "draft";
        }
      } else {
        // Step 2+ always update the row created/used in step 1
        payload.id = currentSubmissionId;
        if (step === 1) payload.data_financial = financialData;
        if (step === 2) payload.data_document = documentData;
        if (form?.schema_approver && step === 3) payload.data_approver = dataApprover;
      }
      // Defensive check: currentSubmissionId must be set for update/read after step 1
      if (step > 0 && !currentSubmissionId) {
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
      if (step === 0 && result.data?.id) setCurrentSubmissionId(result.data.id);
      setInternalStep(step + 1);
    } catch (err: any) {
      setError(err.message || "Failed to save step");
    } finally {
      setIsLoading(false);
    }
  };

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
      // Step 1 logic: create new row if rejected, update if not
      if (step === 0) {
        let prevHistory: string[] = [];
        if (isRejected) {
          if (submissionData?.reject_history && Array.isArray(submissionData.reject_history)) {
            prevHistory = [...submissionData.reject_history];
          }
          if (previousSubmissionId) {
            prevHistory.push(previousSubmissionId);
          }
          payload.reject_history = prevHistory;
          payload.data_non_financial = schema;
          payload.data_user = userInfo;
          payload.status = "draft";
          operation = "create";
        } else {
          payload.id = currentSubmissionId;
          payload.data_non_financial = schema;
          payload.data_user = userInfo;
          operation = currentSubmissionId ? "update" : "create";
          payload.status = "draft";
        }
      } else {
        // Step 2+ always update the row created/used in step 1
        payload.id = currentSubmissionId;
        payload.data_non_financial = schema;
        payload.data_user = userInfo;
      }
      // Defensive check: currentSubmissionId must be set for update/read after step 1
      if (step > 0 && !currentSubmissionId) {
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
      if (step === 0 && result.data?.id) setCurrentSubmissionId(result.data.id);
      setNonFinancialInitial(schema);
      setInternalStep(step + 1);
    } catch (err: any) {
      setError(err.message || "Failed to save step");
    } finally {
      setIsLoading(false);
    }
  };

  // Main render block
  return (
    <Card className="mb-6">
      {/* Themed, Lighter, Full-Width Header */}
      <div className="w-full bg-primary/10" style={{ borderTopLeftRadius: 0, borderTopRightRadius: 0, padding: '1.25rem 2rem', display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
        <span className="text-xl font-bold text-primary" style={{ lineHeight: 1 }}>{form.title}</span>
        <div className="flex flex-col items-end gap-1 text-xs">
          <span className="px-2 py-0.5 rounded bg-red-100 text-red-600 font-medium mb-1">{form.category || 'Uncategorized'}</span>
          <span className="text-gray-700">Version: {form.version || '1.0'}</span>
          <span className="text-gray-700">Status: {form.status ? form.status.charAt(0).toUpperCase() + form.status.slice(1) : 'Draft'}</span>
          <span className="text-gray-700">Published: {form.created_at ? new Date(form.created_at).toLocaleDateString() : '-'}</span>
        </div>
      </div>
      {/* User Profile Card below form title */}
      <div className="bg-gray-50 border rounded p-4 w-full grid grid-cols-3 gap-4 items-center mb-4">
        {/* Photo/avatar */}
        <div className="flex flex-col items-center justify-center">
          <div className="w-20 h-20 rounded-full bg-gray-200 flex items-center justify-center text-3xl font-bold text-primary">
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
          <div className="font-semibold text-lg">{userInfo?.fullName || userInfo?.full_name || userInfo?.email}</div>
          <div className="text-sm text-gray-500">{userInfo?.designation}</div>
          <div className="text-sm text-gray-500">{userInfo?.company}</div>
            </div>
        {/* Column 3: department, unit, phone, address */}
        <div className="flex flex-col gap-1">
          <div className="text-sm text-gray-500">{userInfo?.department}</div>
          <div className="text-sm text-gray-500">{userInfo?.unit}</div>
          <div className="text-sm text-gray-500">{userInfo?.phone}</div>
          <div className="text-sm text-gray-500">{userInfo?.address}</div>
        </div>
      </div>
      <CardHeader />
      <CardContent>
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
              schema={form.schema_document}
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
                  <div className="border rounded-md overflow-hidden">
                    <div className="bg-muted px-4 py-2 flex items-center">
                      <span className="font-medium">Non-Financial Information</span>
                    </div>
                    <div className="p-4">
                      {(reviewData.data_non_financial?.sections || []).map((section: any, sIdx: number) => (
                        <div key={section.title || sIdx} className="mb-6 border-l-4 border-primary bg-white rounded">
                          <div className="px-4 py-2 border-b bg-muted font-semibold text-primary">{section.title}</div>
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
                                  <div className="text-sm text-gray-900 min-h-[1.5em]">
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
                  <div className="border rounded-md overflow-hidden">
                    <div className="bg-muted px-4 py-2 flex items-center">
                      <span className="font-medium">Financial Information</span>
                    </div>
                    <div className="p-4 text-sm">
                      <FinancialTableBuilder
                        value={reviewData.data_financial}
                        readOnly
                      />
                    </div>
                  </div>
                  {/* Documents Summary */}
                  <div className="border rounded-md overflow-hidden">
                    <div className="bg-muted px-4 py-2 flex items-center">
                      <span className="font-medium">Documents</span>
                    </div>
                    <div className="p-4">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="bg-gray-100">
                            <th className="p-2 text-left">Document Name</th>
                            <th className="p-2 text-left">File Name</th>
                            <th className="p-2 text-left">Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {(reviewData.data_document || []).map((doc: any, idx: number) => (
                            <tr key={doc.id || doc.name || idx} className="border-b">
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
                    <div className="space-y-4">
                      <div className="bg-muted px-4 py-2 flex items-center rounded-t-md border border-b-0">
                        <span className="font-medium">Approvers</span>
                      </div>
                      {(reviewData.data_approver || []).map((step: any, stepIdx: number) => (
                        <div key={step.step || stepIdx} className="border rounded-md bg-white shadow-sm">
                          <div className="px-4 py-2 border-b flex items-center justify-between bg-gray-50 rounded-t-md">
                            <span className="font-semibold text-primary">Step {step.step}</span>
                            {step.step_status && <span className="text-xs text-muted-foreground">Status: {step.step_status}</span>}
                          </div>
                          <div className="p-4">
                            <table className="w-full text-xs">
                              <thead>
                                <tr className="bg-gray-100">
                                  <th className="text-left p-2">Name</th>
                                  <th className="text-left p-2">Email</th>
                                  <th className="text-left p-2">Designation</th>
                                  <th className="text-left p-2">Approval Status</th>
                                  <th className="text-left p-2">Stage</th>
                                </tr>
                              </thead>
                              <tbody>
                                {step.approvers.map((a: any, aIdx: number) => (
                                  <tr key={a.id || aIdx} className="border-b">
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
            <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto animate-bounce">
              <svg className="h-10 w-10 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
            </div>
            <h2 className="text-2xl font-bold text-green-700">Submission Successful!</h2>
            <div className="p-4 bg-green-50 border border-green-200 rounded-md">
              <p className="text-green-700">Your form has been submitted successfully.</p>
            </div>
            <div className="flex flex-col gap-4">
              <a href="/user/forms" className="text-green-700 underline">Go to My Forms</a>
          </div>
          </div>
        )}
        {error && <div className="text-red-500 mt-4">{error}</div>}
      </CardContent>
    </Card>
  );
};

export default FormEdit; 