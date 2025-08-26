import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { triggerWebhook } from '@/lib/webhookTrigger';

export async function POST(req: NextRequest) {
  try {
    const { submissionId, approverId, stepIdx, approverIdx, signature, remarks, action } = await req.json();
    if (!submissionId || !approverId || stepIdx === undefined || approverIdx === undefined || !action) {
      return NextResponse.json({ success: false, error: 'Missing required fields' }, { status: 400 });
    }
    if (action === 'approve' && !signature) {
      return NextResponse.json({ success: false, error: 'Signature required for approval' }, { status: 400 });
    }

    // 1. Fetch the submission
    const { data: submission, error: fetchError } = await supabaseAdmin
      .schema('dnexforms')
      .from('forms_submissions')
      .select('*')
      .eq('id', submissionId)
      .single();
    if (fetchError || !submission) {
      return NextResponse.json({ success: false, error: 'Submission not found' }, { status: 404 });
    }

    // 2. Update the approver in data_approver
    let dataApprover = Array.isArray(submission.data_approver)
      ? submission.data_approver
      : typeof submission.data_approver === 'string'
      ? JSON.parse(submission.data_approver)
      : [];
    const now = new Date().toISOString();
    const step = dataApprover[stepIdx];
    if (!step || !Array.isArray(step.approvers) || !step.approvers[approverIdx]) {
      return NextResponse.json({ success: false, error: 'Approver not found in submission' }, { status: 400 });
    }

    if (action === 'approve') {
      // Approve logic
      step.approvers[approverIdx] = {
        ...step.approvers[approverIdx],
        signature,
        approval_stage: step.step_name || step.step || 'approval',
        approval_status: 'approved',
        remarks: remarks || '',
        approved_at: now,
        timestamp: now,
      };
      // Step status: approved if all approved, else ongoing approval
      if (step.approvers.every((a: any) => a.approval_status === 'approved')) {
        step.step_status = 'approved';
      } else {
        step.step_status = 'ongoing approval';
      }
      dataApprover[stepIdx] = step;
      // Check if all steps and all approvers are approved
      const allStepsApproved = dataApprover.every((s: any) =>
        s.step_status === 'approved' &&
        Array.isArray(s.approvers) && s.approvers.every((a: any) => a.approval_status === 'approved')
      );
      const updatedStatus = allStepsApproved ? 'approved' : 'ongoing approval';
      // Update forms_submissions
      const { error: updateError } = await supabaseAdmin
        .schema('dnexforms')
        .from('forms_submissions')
        .update({
          data_approver: dataApprover,
          status: updatedStatus,
          updated_at: now,
        })
        .eq('id', submissionId);
      if (updateError) {
        return NextResponse.json({ success: false, error: updateError.message }, { status: 500 });
      }
      // Insert into forms_approval (historical record)
      const approvalRecord = {
        form_id: submission.form_id,
        submission_id: submissionId,
        approval_stage: step.step_name || step.step || 'approval',
        approval_status: 'approved',
        form_data_snapshot: submission, // full JSON snapshot
        approver_id: approverId,
        approver_name: step.approvers[approverIdx].name || '',
        approver_role: step.approvers[approverIdx].designation || '',
        pre_approval_comments: remarks || '',
        signature,
        approver_key: step.approvers[approverIdx].approver_key || '',
        remarks: remarks || '',
        approved_at: now,
        created_at: now,
        updated_at: now,
      };
      const { error: insertError } = await supabaseAdmin
        .schema('dnexforms')
        .from('forms_approval')
        .insert([approvalRecord]);
      if (insertError) {
        return NextResponse.json({ success: false, error: insertError.message }, { status: 500 });
      }
      await triggerWebhook('trigger_approved', approvalRecord);
      return NextResponse.json({ success: true });
    } else if (action === 'reject') {
      // Reject logic
      step.approvers[approverIdx] = {
        ...step.approvers[approverIdx],
        approval_stage: step.step_name || step.step || 'approval',
        approval_status: 'rejected',
        remarks: remarks || '',
        rejected_at: now,
        timestamp: now,
      };
      // If any approver in this step is rejected, step_status is rejected
      if (step.approvers.some((a: any) => a.approval_status === 'rejected')) {
        step.step_status = 'rejected';
      }
      dataApprover[stepIdx] = step;
      // Set overall form status to rejected
      const updatedStatus = 'rejected';
      const { error: updateError } = await supabaseAdmin
        .schema('dnexforms')
        .from('forms_submissions')
        .update({
          data_approver: dataApprover,
          status: updatedStatus,
          updated_at: now,
        })
        .eq('id', submissionId);
      if (updateError) {
        return NextResponse.json({ success: false, error: updateError.message }, { status: 500 });
      }
      await triggerWebhook('trigger_rejected', approvalRecord);
      return NextResponse.json({ success: true });
    } else {
      return NextResponse.json({ success: false, error: 'Invalid action' }, { status: 400 });
    }
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message || 'Server error' }, { status: 500 });
  }
} 