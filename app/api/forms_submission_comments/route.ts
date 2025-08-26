import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { v4 as uuidv4 } from 'uuid';
import { triggerWebhook } from '@/lib/webhookTrigger';

const ALLOWED_TABLE = 'forms_submission_comments';
const ALLOWED_SCHEMA = 'dnexforms';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const submission_id = searchParams.get('submission_id');
  let query = supabaseAdmin
    .schema(ALLOWED_SCHEMA)
    .from(ALLOWED_TABLE)
    .select();
  if (submission_id) {
    query = query.eq('submission_id', submission_id);
  }
  const { data, error } = await query;
  if (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
  return NextResponse.json({ success: true, data });
}

export async function POST(request: NextRequest) {
  let bodyText = await request.text();
  try {
    const { operation, data } = JSON.parse(bodyText);
    if (!operation) {
      return NextResponse.json({ success: false, error: 'Operation is required.' }, { status: 400 });
    }
    let result;
    switch (operation) {
      case 'create': {
        const insertData = { ...data };
        if (!insertData.id) insertData.id = uuidv4();
        if (!insertData.created_at) insertData.created_at = new Date().toISOString();
        if (!insertData.updated_at) insertData.updated_at = new Date().toISOString();
        const { data: created, error } = await supabaseAdmin
          .schema(ALLOWED_SCHEMA)
          .from(ALLOWED_TABLE)
          .insert(insertData)
          .select()
          .single();
        await triggerWebhook('trigger_comment', created);
        result = { success: !error, data: created, error: error?.message };
        break;
      }
      case 'read': {
        let query = supabaseAdmin
          .schema(ALLOWED_SCHEMA)
          .from(ALLOWED_TABLE)
          .select();
        let found, error;
        if (data?.id) {
          ({ data: found, error } = await query.eq('id', data.id).single());
        } else if (data?.submission_id) {
          ({ data: found, error } = await query.eq('submission_id', data.submission_id));
        } else {
          ({ data: found, error } = await query);
        }
        result = { success: !error, data: found, error: error?.message };
        break;
      }
      case 'update': {
        if (!data?.id) return NextResponse.json({ success: false, error: 'ID is required for update.' }, { status: 400 });
        const updateData = { ...data, updated_at: new Date().toISOString() };
        const { data: updated, error } = await supabaseAdmin
          .schema(ALLOWED_SCHEMA)
          .from(ALLOWED_TABLE)
          .update(updateData)
          .eq('id', data.id)
          .select()
          .single();
        result = { success: !error, data: updated, error: error?.message };
        break;
      }
      case 'delete': {
        if (!data?.id) return NextResponse.json({ success: false, error: 'ID is required for delete.' }, { status: 400 });
        const { data: deleted, error } = await supabaseAdmin
          .schema(ALLOWED_SCHEMA)
          .from(ALLOWED_TABLE)
          .delete()
          .eq('id', data.id)
          .select()
          .single();
        result = { success: !error, data: deleted, error: error?.message };
        break;
      }
      default:
        return NextResponse.json({ success: false, error: `Unknown operation: ${operation}` }, { status: 400 });
    }
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json({ success: false, error: err instanceof Error ? err.message : String(err) });
  }
} 