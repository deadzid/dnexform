'use server';

import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { revalidatePath } from 'next/cache';
import { v4 as uuidv4 } from 'uuid';

export interface FormData {
  title: string;
  description: string;
  category: string;
  schema_user: any;
  schema_non_financial: any;
  schema_financial: any;
  schema_document: any;
  schema_approver: any;
  status: string;
  created_by: string;
}

export async function createForm(formData: FormData) {
  try {
    console.log('Executing createForm server action');
    
    // Add UUID and timestamps
    const completeFormData = {
      id: uuidv4(),
      ...formData,
      // Make sure created_by is properly formatted as UUID
      created_by: formData.created_by,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    console.log('Form data prepared:', {
      id: completeFormData.id,
      title: completeFormData.title,
      category: completeFormData.category,
      created_by: completeFormData.created_by
    });

    // Debug information
    let debugInfo: Record<string, any> = {};
    
    // Verify environment variables are available
    debugInfo.env = {
      hasUrl: Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL),
      hasServiceKey: Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY),
    };
    
    console.log('Environment check:', debugInfo.env);

    // Direct insert with dnexforms schema - most likely to work
    const { data, error } = await supabaseAdmin
      .from('dnexforms.forms')
      .insert(completeFormData)
      .select('id, title, created_at, created_by')
      .single();

    if (!error) {
      revalidatePath('/admin/forms');
      return { 
        success: true, 
        message: 'Form created successfully!', 
        data,
        method: 'direct-with-schema'
      };
    }
    
    debugInfo.mainError = error;

    // If that fails, try raw SQL approach
    try {
      const insertSql = `
        INSERT INTO dnexforms.forms (
          id, title, description, category, 
          schema_user, schema_non_financial, schema_financial, 
          schema_document, schema_approver, status, created_by, 
          created_at, updated_at
        ) VALUES (
          '${completeFormData.id}',
          '${completeFormData.title.replace(/'/g, "''")}',
          '${(completeFormData.description || '').replace(/'/g, "''")}',
          '${completeFormData.category.replace(/'/g, "''")}',
          '${JSON.stringify(completeFormData.schema_user)}'::jsonb,
          '${JSON.stringify(completeFormData.schema_non_financial)}'::jsonb,
          '${JSON.stringify(completeFormData.schema_financial)}'::jsonb,
          '${JSON.stringify(completeFormData.schema_document)}'::jsonb,
          '${JSON.stringify(completeFormData.schema_approver)}'::jsonb,
          '${completeFormData.status.replace(/'/g, "''")}',
          '${completeFormData.created_by}',
          '${completeFormData.created_at}',
          '${completeFormData.updated_at}'
        ) RETURNING id, title, created_at;
      `;
      
      const { data: sqlData, error: sqlError } = await supabaseAdmin.rpc('execute_sql', {
        query_text: insertSql
      });
      
      if (!sqlError && sqlData) {
        revalidatePath('/admin/forms');
        return { 
          success: true, 
          message: 'Form created successfully with SQL!', 
          data: sqlData[0],
          method: 'sql-insert'
        };
      }
      
      debugInfo.sqlError = sqlError;
    } catch (sqlErr: any) {
      debugInfo.sqlException = sqlErr?.message || String(sqlErr);
    }

    // All attempts failed
    return {
      success: false,
      message: 'Failed to create form after multiple attempts',
      debug: debugInfo
    };

  } catch (err: any) {
    console.error('Error creating form:', err);
    return {
      success: false,
      message: err?.message || 'An error occurred while creating the form',
      error: err
    };
  }
} 