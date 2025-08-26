import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Trash2, Plus, ArrowUp, ArrowDown, User, Code } from 'lucide-react';
import ApprovalStepsReactFlowVisualizer from './ApprovalStepsReactFlowVisualizer';
import fieldSettings from '@/app/admin/fieldsetting/fieldSettings.json';

const APPROVER_ROLES = fieldSettings.approverRoles;

interface Approver {
  userId: string;
  role: string;
  notes: string;
  userName?: string;
  showUserList?: boolean;
}

interface ApprovalStep {
  step: number;
  approvers: Approver[];
}

interface SimpleApprovalFlowBuilderProps {
  value?: any;
  onChange?: (steps: any) => void;
  hideTabs?: boolean;
  userProfiles?: { user_id: string; full_name?: string; email?: string; designation?: string }[];
}

export default function SimpleApprovalFlowBuilder({ value, onChange, hideTabs = false, userProfiles }: SimpleApprovalFlowBuilderProps) {
  const [steps, setSteps] = useState<ApprovalStep[]>(
    value && value.length > 0
      ? value
      : [
          { step: 1, approvers: [{ userId: '', role: 'reviewed', notes: '', userName: '', showUserList: false }] },
        ]
  );

  const [tab, setTab] = useState<'builder' | 'json'>('builder');

  // Update parent on change with new structure
  React.useEffect(() => {
    if (onChange) {
      const output = steps.map((step, stepIdx) => ({
        step: step.step,
        step_status: '',
        approvers: step.approvers.map((a) => {
          const user = userProfiles?.find(u => u.user_id === a.userId);
          return {
            id: user?.user_id || a.userId,
            name: user?.full_name || '',
            email: user?.email || '',
            designation: user?.designation || '',
            approval_status: '',
            approval_stage: a.role || '',
            signature: '',
            approver_key: user?.user_id || a.userId,
            telegram: user?.telegram || null,
          };
        })
      }));
      onChange(output);
    }
  }, [steps, onChange, userProfiles]);

  // Step actions
  const addStep = () => {
    setSteps(prev => [
      ...prev,
      {
        step: prev.length + 1,
        approvers: [{ userId: '', role: 'reviewed', notes: '', userName: '', showUserList: false }],
      },
    ]);
  };

  const removeStep = (idx: number) => {
    setSteps(prev => {
      const newSteps = prev.filter((_, i) => i !== idx).map((s, i) => ({ ...s, step: i + 1 }));
      return newSteps;
    });
  };

  const moveStep = (idx: number, dir: -1 | 1) => {
    setSteps(prev => {
      const newSteps = [...prev];
      const targetIdx = idx + dir;
      if (targetIdx < 0 || targetIdx >= newSteps.length) return prev;
      [newSteps[idx], newSteps[targetIdx]] = [newSteps[targetIdx], newSteps[idx]];
      // Re-number steps
      return newSteps.map((s, i) => ({ ...s, step: i + 1 }));
    });
  };

  // Approver actions
  const addApprover = (stepIdx: number) => {
    setSteps(prev => prev.map((s, i) =>
      i === stepIdx
        ? { ...s, approvers: [...s.approvers, { userId: '', role: 'reviewed', notes: '', userName: '', showUserList: false }] }
        : s
    ));
  };

  const removeApprover = (stepIdx: number, approverIdx: number) => {
    setSteps(prev => prev.map((s, i) =>
      i === stepIdx
        ? { ...s, approvers: s.approvers.filter((_, j) => j !== approverIdx) }
        : s
    ));
  };

  const updateApprover = (stepIdx: number, approverIdx: number, updates: Partial<Approver>) => {
    setSteps(prev => prev.map((s, i) =>
      i === stepIdx
        ? {
            ...s,
            approvers: s.approvers.map((a, j) =>
              j === approverIdx ? { ...a, ...updates } : a
            ),
          }
        : s
    ));
  };

  return (
    <div className="w-full flex flex-col gap-6">
      {!hideTabs && (
        <div className="flex flex-row gap-0 w-full">
          {/* Vertical Tabs */}
          <div className="flex flex-col gap-1 pr-0 sm:pr-6 min-w-[140px] items-stretch">
            <button
              className={`flex items-center gap-2 px-4 py-2 rounded-l-md border-l-4 transition-colors duration-150 text-left ${tab === 'builder' ? 'border-primary text-primary bg-white font-semibold' : 'border-transparent text-gray-500 bg-gray-50'}`}
              onClick={() => setTab('builder')}
              type="button"
            >
              <User className="h-4 w-4" /> Form Builder
            </button>
            <button
              className={`flex items-center gap-2 px-4 py-2 rounded-l-md border-l-4 transition-colors duration-150 text-left ${tab === 'json' ? 'border-primary text-primary bg-white font-semibold' : 'border-transparent text-gray-500 bg-gray-50'}`}
              onClick={() => setTab('json')}
              type="button"
            >
              <Code className="h-4 w-4" /> Code (JSON)
            </button>
          </div>
          {/* Tab Content */}
          <div className="flex-1 min-w-0">
            {tab === 'builder' ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8 w-full min-h-[400px]">
                {/* Builder (left) */}
                <div className="w-full min-w-0">
                  <div className="flex justify-between items-center mb-4">
                    <h3 className="text-lg font-semibold">Approval Steps</h3>
                    <Button onClick={addStep} variant="default"><Plus className="h-4 w-4 mr-1" />Add Step</Button>
                  </div>
                  {steps.map((step, idx) => (
                    <div key={step.step} className="border rounded-lg p-4 bg-card dark:bg-card text-card-foreground shadow-sm relative mb-6">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="font-bold text-primary">Step {step.step}</span>
                        <Button size="icon" variant="ghost" onClick={() => moveStep(idx, -1)} disabled={idx === 0}><ArrowUp className="h-4 w-4" /></Button>
                        <Button size="icon" variant="ghost" onClick={() => moveStep(idx, 1)} disabled={idx === steps.length - 1}><ArrowDown className="h-4 w-4" /></Button>
                        <Button size="icon" variant="ghost" onClick={() => removeStep(idx)} disabled={steps.length === 1}><Trash2 className="h-4 w-4 text-red-500" /></Button>
                      </div>
                      {/* Approvers */}
                      <div className="mb-2">
                        <span className="font-medium">Approvers</span>
                        <Button size="sm" variant="outline" className="ml-2" onClick={() => addApprover(idx)}><Plus className="h-4 w-4 mr-1" />Add Approver</Button>
                      </div>
                      <div className="space-y-2">
                        {step.approvers.map((approver: Approver, aIdx: number) => (
                          <div key={aIdx} className="flex items-center gap-2 bg-muted dark:bg-muted text-card-foreground rounded p-2">
                            <Select value={approver.userId} onValueChange={userId => updateApprover(idx, aIdx, { userId, userName: '', showUserList: false })}>
                              <SelectTrigger className="w-64 h-8 text-xs bg-white">
                                <SelectValue placeholder="Select user" />
                              </SelectTrigger>
                              <SelectContent>
                                {userProfiles && userProfiles.length > 0 && userProfiles.map(u => {
                                  if (!('user_id' in u)) return null;
                                  const key = u.user_id;
                                  let label = key;
                                  if ('full_name' in u && u.full_name) label = u.full_name;
                                  else if ('email' in u && u.email) label = u.email;
                                  const designation = 'designation' in u ? u.designation : undefined;
                                  return (
                                    <SelectItem key={key} value={key}>
                                      {label} {designation ? `(${designation})` : ''}
                                    </SelectItem>
                                  );
                                })}
                              </SelectContent>
                            </Select>
                            <Select value={approver.role} onValueChange={role => updateApprover(idx, aIdx, { role })}>
                              <SelectTrigger className="w-36 h-8 text-xs bg-white">
                                <SelectValue placeholder="Select role" />
                              </SelectTrigger>
                              <SelectContent>
                                {APPROVER_ROLES.map(r => (
                                  <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <Input value={approver.notes} onChange={e => updateApprover(idx, aIdx, { notes: e.target.value })} className="w-48 h-8 text-xs" placeholder="Add notes (optional)" />
                            <Button size="icon" variant="ghost" onClick={() => removeApprover(idx, aIdx)} disabled={step.approvers.length === 1}><Trash2 className="h-4 w-4 text-red-500" /></Button>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
                {/* Visualizer (right) */}
                <div className="w-full md:w-auto flex justify-center items-start min-w-0">
                  <ApprovalStepsReactFlowVisualizer steps={steps} users={userProfiles} />
                </div>
              </div>
            ) : (
              <div className="w-full">
                <textarea
                  className="w-full font-mono text-sm bg-gray-100 rounded p-4 border"
                  rows={16}
                  value={JSON.stringify(steps, null, 2)}
                  readOnly
                />
              </div>
            )}
          </div>
        </div>
      )}
      {hideTabs && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 w-full min-h-[400px]">
          {/* Builder (left) */}
          <div className="w-full min-w-0">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold">Approval Steps</h3>
              <Button onClick={addStep} variant="default"><Plus className="h-4 w-4 mr-1" />Add Step</Button>
            </div>
            {steps.map((step, idx) => (
              <div key={step.step} className="border rounded-lg p-4 bg-card dark:bg-card text-card-foreground shadow-sm relative mb-6">
                <div className="flex items-center gap-2 mb-2">
                  <span className="font-bold text-primary">Step {step.step}</span>
                  <Button size="icon" variant="ghost" onClick={() => moveStep(idx, -1)} disabled={idx === 0}><ArrowUp className="h-4 w-4" /></Button>
                  <Button size="icon" variant="ghost" onClick={() => moveStep(idx, 1)} disabled={idx === steps.length - 1}><ArrowDown className="h-4 w-4" /></Button>
                  <Button size="icon" variant="ghost" onClick={() => removeStep(idx)} disabled={steps.length === 1}><Trash2 className="h-4 w-4 text-red-500" /></Button>
                </div>
                {/* Approvers */}
                <div className="mb-2">
                  <span className="font-medium">Approvers</span>
                  <Button size="sm" variant="outline" className="ml-2" onClick={() => addApprover(idx)}><Plus className="h-4 w-4 mr-1" />Add Approver</Button>
                </div>
                <div className="space-y-2">
                  {step.approvers.map((approver: Approver, aIdx: number) => (
                    <div key={aIdx} className="flex items-center gap-2 bg-muted dark:bg-muted text-card-foreground rounded p-2">
                      <Select value={approver.userId} onValueChange={userId => updateApprover(idx, aIdx, { userId, userName: '', showUserList: false })}>
                        <SelectTrigger className="w-64 h-8 text-xs bg-white">
                          <SelectValue placeholder="Select user" />
                        </SelectTrigger>
                        <SelectContent>
                          {userProfiles && userProfiles.length > 0 && userProfiles.map(u => {
                            if (!('user_id' in u)) return null;
                            const key = u.user_id;
                            let label = key;
                            if ('full_name' in u && u.full_name) label = u.full_name;
                            else if ('email' in u && u.email) label = u.email;
                            const designation = 'designation' in u ? u.designation : undefined;
                            return (
                              <SelectItem key={key} value={key}>
                                {label} {designation ? `(${designation})` : ''}
                              </SelectItem>
                            );
                          })}
                        </SelectContent>
                      </Select>
                      <Select value={approver.role} onValueChange={role => updateApprover(idx, aIdx, { role })}>
                        <SelectTrigger className="w-36 h-8 text-xs bg-white">
                          <SelectValue placeholder="Select role" />
                        </SelectTrigger>
                        <SelectContent>
                          {APPROVER_ROLES.map(r => (
                            <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Input value={approver.notes} onChange={e => updateApprover(idx, aIdx, { notes: e.target.value })} className="w-48 h-8 text-xs" placeholder="Add notes (optional)" />
                      <Button size="icon" variant="ghost" onClick={() => removeApprover(idx, aIdx)} disabled={step.approvers.length === 1}><Trash2 className="h-4 w-4 text-red-500" /></Button>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
          {/* Visualizer (right) */}
          <div className="w-full md:w-auto flex justify-center items-start min-w-0">
            <ApprovalStepsReactFlowVisualizer steps={steps} users={userProfiles} />
          </div>
        </div>
      )}
    </div>
  );
} 