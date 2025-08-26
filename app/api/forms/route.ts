import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { v4 as uuidv4 } from 'uuid';
import { triggerWebhook } from '@/lib/webhookTrigger';

const ALLOWED_SCHEMA = 'dnexforms';

function sanitizeTable(table: string) {
  // Only allow alphanumeric and underscores
  return table.replace(/[^a-zA-Z0-9_]/g, '');
}

export async function POST(request: NextRequest) {
  console.log('API /api/forms called');
  let bodyText = await request.text();
  console.log('Incoming request body:', bodyText);
  request = new NextRequest(request.url, { method: request.method, headers: request.headers, body: bodyText });
  try {
    const { table, operation, data } = JSON.parse(bodyText);
    if (!table || !operation) {
      return NextResponse.json({ success: false, error: 'Table and operation are required.' }, { status: 400 });
    }
    const sanitizedTable = sanitizeTable(table);

    let result;
    let debug: any = { columnTests: {}, singleFieldTests: {} };
    switch (operation) {
      case 'create': {
        const insertData = { ...data };
        if (!insertData.id) insertData.id = uuidv4();
        if (!insertData.created_at) insertData.created_at = new Date().toISOString();
        if (!insertData.updated_at) insertData.updated_at = new Date().toISOString();
        const { data: created, error } = await supabaseAdmin
          .schema(ALLOWED_SCHEMA)
          .from(sanitizedTable)
          .insert(insertData)
          .select()
          .single();
        if (error) {
          debug.mainError = error;
          console.error('Supabase insert error:', error);
          for (const key of Object.keys(insertData)) {
            const testData = { ...insertData };
            delete testData[key];
            const { error: testError } = await supabaseAdmin
              .schema(ALLOWED_SCHEMA)
              .from(sanitizedTable)
              .insert(testData)
              .select()
              .single();
            debug.columnTests[key] = testError ? testError.message : 'ok';
          }
          for (const key of Object.keys(insertData)) {
            const baseFields: Record<string, any> = {
              id: insertData.id,
              title: insertData.title || 'test',
              category: insertData.category || 'test',
              created_at: insertData.created_at,
              updated_at: insertData.updated_at
            };
            if (key !== 'id' && key !== 'title' && key !== 'category' && key !== 'created_at' && key !== 'updated_at') {
              (baseFields as Record<string, any>)[key] = insertData[key];
            }
            const { error: singleFieldError } = await supabaseAdmin
              .schema(ALLOWED_SCHEMA)
              .from(sanitizedTable)
              .insert(baseFields)
              .select()
              .single();
            debug.singleFieldTests[key] = singleFieldError ? singleFieldError.message : 'ok';
          }
        }
        result = { success: !error, data: created, error: error?.message, debug };
        if (result.success) {
          triggerWebhook('trigger_formsubmit', created);
        }
        break;
      }
      case 'read': {
        let query = supabaseAdmin
          .schema(ALLOWED_SCHEMA)
          .from(sanitizedTable)
          .select();

        let found, error;
        if (data?.id) {
          ({ data: found, error } = await query.eq('id', data.id).single());
        } else {
          // Apply filters from data object
          if (data) {
            Object.keys(data).forEach(key => {
              if (data[key] !== undefined && data[key] !== null) {
                query = query.eq(key, data[key]);
              }
            });
          }
          ({ data: found, error } = await query);
        }
        if (error) {
          debug = error;
          console.error('Supabase read error:', error);
        }
        result = { success: !error, data: found, error: error?.message, debug };
        break;
      }
      case 'update': {
        if (!data?.id) return NextResponse.json({ success: false, error: 'ID is required for update.' }, { status: 400 });
        const updateData = { ...data, updated_at: new Date().toISOString() };
        const { data: updated, error } = await supabaseAdmin
          .schema(ALLOWED_SCHEMA)
          .from(sanitizedTable)
          .update(updateData)
          .eq('id', data.id)
          .select()
          .single();
        if (error) {
          debug = error;
          console.error('Supabase update error:', error);
        }
        result = { success: !error, data: updated, error: error?.message, debug };
        if (result.success) {
          triggerWebhook('trigger_formupdate', updated);
        }
        break;
      }
      case 'delete': {
        if (!data?.id) return NextResponse.json({ success: false, error: 'ID is required for delete.' }, { status: 400 });
        const { data: deleted, error } = await supabaseAdmin
          .schema(ALLOWED_SCHEMA)
          .from(sanitizedTable)
          .delete()
          .eq('id', data.id)
          .select()
          .single();
        if (error) {
          debug = error;
          console.error('Supabase delete error:', error);
        }
        result = { success: !error, data: deleted, error: error?.message, debug };
        if (result.success) {
          triggerWebhook('trigger_formdelete', deleted);
        }
        break;
      }
      default:
        return NextResponse.json({ success: false, error: `Unknown operation: ${operation}` }, { status: 400 });
    }
    return NextResponse.json(result);
  } catch (err) {
    console.error('API error:', err);
    return NextResponse.json({ success: false, error: err instanceof Error ? err.message : String(err), debug: err });
  }
} 