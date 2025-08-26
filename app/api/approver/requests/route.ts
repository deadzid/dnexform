import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';

// Mock DB fetch functions (replace with real DB logic)
async function getAllSubmissions() {
  const { data, error } = await supabaseAdmin
    .schema('dnexforms')
    .from('forms_submissions')
    .select('*');
  if (error) throw new Error(error.message);
  return data || [];
}

async function getFormsByIds(formIds: string[]) {
  if (!formIds.length) return [];
  const { data, error } = await supabaseAdmin
    .from('forms')
    .select('*')
    .in('id', formIds);
  if (error) throw new Error(error.message);
  return data || [];
}

async function getSubmissionsForApprover(id: string) {
  const { data, error } = await supabaseAdmin
    .schema('dnexforms')
    .from('forms_submissions')
    .select('*');
  if (error) throw new Error(error.message);
  // Filter in Node.js for nested approver id
  return (data || []).filter(sub => {
    try {
      const approverSteps = Array.isArray(sub.data_approver)
        ? sub.data_approver
        : typeof sub.data_approver === 'string'
        ? JSON.parse(sub.data_approver)
        : [];
      return approverSteps.some((step: any) =>
        Array.isArray(step.approvers) &&
        step.approvers.some((a: any) => a.id === id)
      );
    } catch {
      return false;
    }
  });
}

export async function POST(req: NextRequest) {
  try {
    const { userId, id } = await req.json();
    const approverId = id || userId;
    if (!approverId) return NextResponse.json({ success: false, error: 'Missing user id' }, { status: 400 });

    const submissions = await getSubmissionsForApprover(approverId);
    return NextResponse.json({ success: true, data: { submissions } });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message || 'Server error' }, { status: 500 });
  }
} 