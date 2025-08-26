import React, { useState, useEffect } from 'react';
import { Eye, CheckCircle, XCircle, Clock, Check, X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import FinancialTableBuilder from '@/components/form-builder/FinancialTableBuilder';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import fieldSettings from '@/app/admin/fieldsetting/fieldSettings.json';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Info } from 'lucide-react';
import SignatureCanvas from 'react-signature-canvas';
import { toast } from '@/components/ui/use-toast';

interface SubmissionReviewProps {
  submission: any;
  userProfiles?: any[];
  onRefresh?: () => void;
}

const SubmissionReview: React.FC<SubmissionReviewProps> = ({ submission, userProfiles = [], onRefresh }) => {
  const [fileToView, setFileToView] = useState<any>(null);
  const [tab, setTab] = useState<'nonfinancial' | 'financial'>('nonfinancial');
  const nonFinancialSections = submission?.data_non_financial?.sections || [];
  const financialData = submission?.data_financial;
  const documentData = submission?.data_document || [];
  const approverData = submission?.data_approver || [];
  const [sessionUserId, setSessionUserId] = useState<string | null>(null);
  const [actionDialog, setActionDialog] = useState<{ open: boolean; type: 'approve' | 'reject' | null; stepIdx?: number; approverIdx?: number }>({ open: false, type: null });
  const [remark, setRemark] = useState('');
  const [signing, setSigning] = useState(false);
  const [signature, setSignature] = useState('');
  const sigPadRef = React.useRef<any>(null);

  useEffect(() => {
    fetch('/api/auth/session-info')
      .then(res => res.json())
      .then(data => {
        if (data?.user?.id) setSessionUserId(data.user.id);
      });
  }, []);

  return (
    <div>
      {/* Header with title, reference ID, and status badge */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-4">
        <div>
          <div className="text-xl font-semibold">{submission?.form_title || 'Service Request Form'}</div>
          {submission?.id && (
            <div className="text-sm text-muted-foreground">Reference ID: {submission.id}</div>
          )}
        </div>
        <div className="mt-2 md:mt-0 flex items-center gap-2">
          <span className="text-sm mr-1">Status:</span>
          {(() => {
            const status = fieldSettings.submissionStatuses.find(s => s.value === submission?.status);
            return status ? (
              <span
                className="inline-block rounded px-2 py-1 text-xs font-semibold border"
                style={{ background: status.color, color: status.fontColor, borderColor: status.color }}
              >
                {status.label}
              </span>
            ) : (
              <span className="inline-block rounded px-2 py-1 text-xs font-semibold bg-gray-200 text-gray-700 border border-gray-300">
                {submission?.status || 'Unknown'}
              </span>
            );
          })()}
        </div>
      </div>
      {/* Main grid content */}
      <div className="grid grid-cols-1 md:grid-cols-[7fr_3fr] gap-6">
        {/* Left: Non-Financial and Financial */}
        <div className="space-y-6">
          <Tabs value={tab} onValueChange={value => setTab(value as 'nonfinancial' | 'financial')} className="w-full">
            <TabsList className="mb-2">
              <TabsTrigger value="nonfinancial" className="data-[state=active]:text-red-600 data-[state=active]:border-b-2 data-[state=active]:border-red-600 rounded-none px-4 py-2">Non-Financial</TabsTrigger>
              <TabsTrigger value="financial" className="data-[state=active]:text-red-600 data-[state=active]:border-b-2 data-[state=active]:border-red-600 rounded-none px-4 py-2">Financial</TabsTrigger>
            </TabsList>
            <TabsContent value="nonfinancial">
              {/* Non-Financial Data Summary */}
              {nonFinancialSections.length > 0 && (
                <div className="border rounded-md overflow-hidden">
                  <div className="bg-muted px-4 py-2 flex items-center">
                    <span className="font-medium">Non-Financial Information</span>
                  </div>
                  <div className="p-4">
                    {nonFinancialSections.map((section: any, sIdx: number) => (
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
              )}
            </TabsContent>
            <TabsContent value="financial">
              {/* Financial Data Summary */}
              {financialData && (
                <div className="border rounded-md overflow-hidden">
                  <div className="bg-muted px-4 py-2 flex items-center">
                    <span className="font-medium">Financial Information</span>
                  </div>
                  <div className="p-4 text-sm">
                    <FinancialTableBuilder value={financialData} readOnly />
                  </div>
                </div>
              )}
            </TabsContent>
          </Tabs>
        </div>
        {/* Right: Documents and Approvers */}
        <div className="space-y-6">
          {/* Approvers Summary - moved above Documents */}
          <TooltipProvider>
            {approverData.length > 0 && (
              <div className="border rounded-md bg-white shadow-sm overflow-hidden">
                <div className="bg-muted px-4 py-2 flex items-center rounded-t-md border-b">
                  <span className="font-medium">Approvers</span>
                </div>
                <div className="p-4 space-y-6">
                  {approverData.map((step: any, stepIdx: number) => {
                    // Determine color by status
                    let borderColor = 'border-yellow-500';
                    let headerBg = 'bg-yellow-50';
                    let headerText = 'text-yellow-700';
                    if (step.step_status === 'approved') {
                      borderColor = 'border-green-600';
                      headerBg = 'bg-green-50';
                      headerText = 'text-green-700';
                    } else if (step.step_status === 'rejected') {
                      borderColor = 'border-red-600';
                      headerBg = 'bg-red-50';
                      headerText = 'text-red-700';
                    }
                    // Step gating logic
                    let prevApproved = true;
                    if (stepIdx > 0) {
                      const prevStep = approverData[stepIdx - 1];
                      prevApproved = prevStep.step_status === 'approved';
                    }
                    const stepDisabled = step.step_status === '' && !prevApproved;
                    return (
                      <div key={step.step || stepIdx} className={`mb-6 border-l-4 ${borderColor} bg-white rounded ${stepDisabled ? 'opacity-60 pointer-events-none' : ''}`}> 
                        <div className={`px-4 py-2 border-b ${headerBg} font-semibold ${headerText} flex items-center justify-between relative`}>
                          <span className="flex items-center gap-2">
                            Step {step.step}
                            {stepDisabled && (
                              <span className="relative">
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <Info className="w-4 h-4 text-yellow-500 cursor-pointer absolute left-full ml-2 top-1/2 -translate-y-1/2 z-10 pointer-events-auto" />
                                  </TooltipTrigger>
                                  <TooltipContent side="top">
                                    {fieldSettings.tooltips?.approverStepBlocked?.message || 'Previous step must be approved first.'}
                                  </TooltipContent>
                                </Tooltip>
                              </span>
                            )}
                          </span>
                          {step.step_status && <span className="text-xs font-normal">Status: {step.step_status}</span>}
                        </div>
                        <div className="p-4 space-y-2">
                          {step.approvers.map((a: any, aIdx: number) => {
                            let statusIcon = <Clock className="w-6 h-6 text-yellow-500" />;
                            if (a.approval_status === 'approved') statusIcon = <CheckCircle className="w-6 h-6 text-green-600" />;
                            if (a.approval_status === 'rejected') statusIcon = <XCircle className="w-6 h-6 text-red-600" />;
                            const canAct = sessionUserId && a.id === sessionUserId && (!a.approval_status || a.approval_status === 'pending') && !stepDisabled;
                            return (
                              <div key={a.id || aIdx} className={`flex items-center py-2 ${aIdx < step.approvers.length - 1 ? 'border-b' : ''}`}>
                                <div className="flex-1 flex flex-col">
                                  <span className="font-medium text-sm">{a.name || '-'}</span>
                                  <span className="text-xs text-muted-foreground">{a.email || '-'}</span>
                                  <span className="text-xs text-muted-foreground">{a.designation || '-'}</span>
                                  {canAct && (
                                    <div className="mt-2 flex gap-2 items-center">
                                      <Button size="sm" className="bg-green-600 hover:bg-green-700 text-white px-2 py-1 text-sm min-w-[120px]" onClick={() => setActionDialog({ open: true, type: 'approve', stepIdx, approverIdx: aIdx })}>
                                        <Check className="w-4 h-4 mr-1" /> Approve
                                      </Button>
                                      <Button size="sm" className="bg-red-600 hover:bg-red-700 text-white px-2 py-1 text-sm min-w-[120px]" onClick={() => setActionDialog({ open: true, type: 'reject', stepIdx, approverIdx: aIdx })}>
                                        <X className="w-4 h-4 mr-1" /> Reject
                                      </Button>
                                    </div>
                                  )}
                                  {/* If cannot act but is current user, show disabled buttons for clarity */}
                                  {!canAct && sessionUserId && a.id === sessionUserId && (!a.approval_status || a.approval_status === 'pending') && stepDisabled && (
                                    <div className="mt-2 flex gap-2 items-center">
                                      <Button size="sm" className="min-w-[120px]" disabled>
                                        <Check className="w-4 h-4 mr-1" /> Approve
                                      </Button>
                                      <Button size="sm" className="min-w-[120px]" disabled>
                                        <X className="w-4 h-4 mr-1" /> Reject
                                      </Button>
                                    </div>
                                  )}
                                </div>
                                <div className="w-8 flex justify-center items-center">{statusIcon}</div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </TooltipProvider>
          {/* Documents Summary */}
          {documentData.length > 0 && (
            <div className="border rounded-md overflow-hidden">
              <div className="bg-muted px-4 py-2 flex items-center">
                <span className="font-medium">Documents</span>
              </div>
              <div className="p-4">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-gray-100">
                      <th className="p-2 text-left">Document Name</th>
                      <th className="p-2 text-left">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {documentData.filter((doc: any) => doc.publicUrl || doc.file || doc.originalFilename).map((doc: any, idx: number) => (
                      <tr key={doc.id || doc.name || idx} className="border-b">
                        <td className="p-2 font-medium">{doc.name}</td>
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
          )}
        </div>
      </div>
      <Dialog open={actionDialog.open} onOpenChange={open => !open && setActionDialog({ open: false, type: null })}>
        <DialogContent className="p-6">
          <DialogHeader>
            <DialogTitle>{actionDialog.type === 'approve' ? 'Approve' : 'Reject'} Request</DialogTitle>
          </DialogHeader>
          <div className="my-4">
            <label className="block text-sm font-medium mb-1">Remark {actionDialog.type === 'reject' && <span className="text-red-500">*</span>}</label>
            <textarea
              className="border rounded px-2 py-1 text-sm w-full min-h-[60px]"
              value={remark}
              onChange={e => setRemark(e.target.value)}
              placeholder="Enter remark"
              required={actionDialog.type === 'reject'}
            />
          </div>
          {actionDialog.type === 'approve' && (
            <div className="mb-4">
              <label className="block text-sm font-medium mb-1">Signature</label>
              <div className="border-2 border-dashed border-gray-300 rounded bg-muted p-2 flex flex-col items-center w-full relative">
                <SignatureCanvas
                  ref={sigPadRef}
                  penColor="black"
                  canvasProps={{ width: 300, height: 100, className: 'sigCanvas rounded bg-transparent w-[300px] h-[100px]' }}
                  onEnd={() => setSignature(sigPadRef.current?.isEmpty() ? '' : sigPadRef.current?.toDataURL())}
                />
                {sigPadRef.current?.isEmpty && sigPadRef.current.isEmpty() && (
                  <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-gray-400 pointer-events-none select-none text-sm">Sign here</span>
                )}
                <button
                  type="button"
                  className="mt-2 text-xs text-blue-600 underline"
                  onClick={() => { sigPadRef.current?.clear(); setSignature(''); }}
                >
                  Clear Signature
                </button>
              </div>
            </div>
          )}
          <DialogFooter className="flex flex-row gap-4 justify-between items-center pt-4">
            <Button variant="outline" onClick={() => setActionDialog({ open: false, type: null })} className="min-w-[120px]">
              Cancel
            </Button>
            <Button
              className={
                (actionDialog.type === 'approve'
                  ? 'bg-green-600 hover:bg-green-700 text-white'
                  : 'bg-red-600 hover:bg-red-700 text-white') +
                ' min-w-[120px] font-semibold flex items-center justify-center'
              }
              disabled={
                (actionDialog.type === 'reject' && (!remark.trim() || signing)) ||
                (actionDialog.type === 'approve' && (!signature || signing))
              }
              onClick={async () => {
                if (actionDialog.type === 'approve') {
                  setSigning(true);
                  try {
                    const res = await fetch('/api/approver/approve', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({
                        submissionId: submission.id,
                        approverId: sessionUserId,
                        stepIdx: actionDialog.stepIdx,
                        approverIdx: actionDialog.approverIdx,
                        signature,
                        remarks: remark,
                        action: 'approve',
                      }),
                    });
                    const data = await res.json();
                    if (data.success) {
                      setActionDialog({ open: false, type: null });
                      setRemark('');
                      setSignature('');
                      sigPadRef.current?.clear();
                      toast({ title: 'Approval successful', description: 'The approval has been recorded.' });
                      if (typeof onRefresh === 'function') onRefresh();
                    } else {
                      alert(data.error || 'Approval failed');
                    }
                  } catch (err) {
                    alert('Network error');
                  } finally {
                    setSigning(false);
                  }
                } else if (actionDialog.type === 'reject') {
                  setSigning(true);
                  try {
                    const res = await fetch('/api/approver/approve', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({
                        submissionId: submission.id,
                        approverId: sessionUserId,
                        stepIdx: actionDialog.stepIdx,
                        approverIdx: actionDialog.approverIdx,
                        remarks: remark,
                        action: 'reject',
                      }),
                    });
                    const data = await res.json();
                    if (data.success) {
                      setActionDialog({ open: false, type: null });
                      setRemark('');
                      setSignature('');
                      sigPadRef.current?.clear();
                      toast({ title: 'Rejected', description: 'The rejection has been recorded.' });
                      if (typeof onRefresh === 'function') onRefresh();
                    } else {
                      alert(data.error || 'Rejection failed');
                    }
                  } catch (err) {
                    alert('Network error');
                  } finally {
                    setSigning(false);
                  }
                }
              }}
            >
              {actionDialog.type === 'approve' ? <Check className="w-4 h-4 mr-1" /> : <X className="w-4 h-4 mr-1" />}
              {actionDialog.type === 'approve' ? 'Approve' : 'Reject'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default SubmissionReview; 