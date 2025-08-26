import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';

/**
 * Debug endpoint to test direct form insertion using Supabase's from().insert() method
 */
export async function GET() {
  try {
    // Create a simple test form
    const testForm = {
      title: 'Test Form ' + new Date().toISOString(),
      description: 'Test form created via direct insert',
      category: 'admin',
      schema_user: { version: 1, fields: [] },
      schema_non_financial: { version: 1, fields: [] },
      schema_financial: { version: 1, fields: [] },
      schema_document: { version: 1, fields: [] },
      schema_approver: { version: 1, fields: [] },
      created_by: 'direct-insert-test'
    };
    
    console.log('Attempting direct insert with Supabase client');
    
    // Attempt direct insertion using Supabase client
    const { data, error } = await supabaseAdmin
      .from('forms')
      .insert(testForm)
      .select('id, title, created_at')
      .single();
    
    if (error) {
      console.error('Direct insert error:', error);
      
      return NextResponse.json({
        success: false,
        message: 'Failed to insert form directly',
        error: error,
        form: testForm
      }, { status: 500 });
    }
    
    console.log('Direct insert successful:', data);
    
    return NextResponse.json({
      success: true,
      message: 'Form created successfully via direct insert',
      formId: data.id,
      form: data
    });
  } catch (error) {
    console.error('Error in direct form insert:', error);
    
    return NextResponse.json({
      success: false,
      message: 'Error testing direct form insert',
      error: error instanceof Error ? error.message : String(error)
    }, { status: 500 });
  }
} 