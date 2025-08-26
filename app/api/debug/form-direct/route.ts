import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { executeDirectQuery } from '@/lib/database';

/**
 * Debug logger function that provides detailed, consistent debugging
 */
function debugLog(stage: string, message: string, data?: any) {
  const timestamp = new Date().toISOString();
  console.log(`[FORM_DIRECT:${stage}] ${timestamp} - ${message}`, data ? data : '');
}

/**
 * POST /api/debug/form-direct
 * Direct form creation bypassing the regular API
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { title, description, category, schema_non_financial } = body;
    
    // Validation
    if (!title || !category) {
      return NextResponse.json({
        success: false,
        message: 'Title and category are required'
      }, { status: 400 });
    }
    
    // Prepare form data for direct insert
    const formData = {
      title,
      description: description || '',
      category,
      schema_user: JSON.stringify({}),
      schema_non_financial: schema_non_financial || JSON.stringify({}),
      schema_financial: JSON.stringify({}),
      schema_document: JSON.stringify({}),
      schema_approver: JSON.stringify({}),
      created_by: 'direct-api'
    };
    
    debugLog('DIRECT_INSERT', 'Attempting direct insert', formData);
    
    // Try with schema qualification
    try {
      const { data, error } = await supabaseAdmin
        .schema('dnexforms')
        .from('forms')
        .insert([formData])
        .select('id, title, created_at');
      
      if (error) {
        console.error('Error with direct insert:', error);
        
        return NextResponse.json({
          success: false,
          message: 'Failed to insert form',
          error: JSON.stringify(error),
          details: {
            code: error.code,
            message: error.message,
            hint: error.hint,
            details: error.details
          }
        }, { status: 500 });
      }
      
      return NextResponse.json({
        success: true,
        message: 'Form created successfully',
        form: data
      });
    } catch (error) {
      console.error('Exception during form insert:', error);
      
      return NextResponse.json({
        success: false,
        message: 'Error during form insert',
        error: error instanceof Error ? error.message : String(error)
      }, { status: 500 });
    }
  } catch (error) {
    console.error('Error in form-direct API route:', error);
    
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : String(error),
      message: 'An error occurred processing the request'
    }, { status: 500 });
  }
}

/**
 * GET /api/debug/form-direct
 * Test form creation with simple data
 */
export async function GET() {
  debugLog('GET_REQUEST', 'Starting form-direct GET request');
  
  // Create schema if it doesn't exist
  try {
    const schemaQuery = 'CREATE SCHEMA IF NOT EXISTS dnexforms';
    const schemaResult = await executeDirectQuery(schemaQuery);
    
    if (!schemaResult.success) {
      return NextResponse.json({
        success: false,
        message: 'Failed to create schema',
        error: schemaResult.message || 'Unknown error'
      }, { status: 500 });
    }
    
    // Create forms table if it doesn't exist
    const tableQuery = `
      CREATE TABLE IF NOT EXISTS dnexforms.forms (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        title TEXT NOT NULL,
        description TEXT,
        category TEXT NOT NULL,
        schema_user JSONB DEFAULT '{}',
        schema_non_financial JSONB DEFAULT '{}',
        schema_financial JSONB DEFAULT '{}',
        schema_document JSONB DEFAULT '{}',
        schema_approver JSONB DEFAULT '{}',
        created_by TEXT,
        embedded_vector VECTOR(1536),
        created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
      )
    `;
    
    const tableResult = await executeDirectQuery(tableQuery);
    
    if (!tableResult.success) {
      return NextResponse.json({
        success: false,
        message: 'Failed to create forms table',
        error: tableResult.message || 'Unknown error'
      }, { status: 500 });
    }
    
    // Create dummy data
    const dummyTitle = 'Test Form ' + new Date().toISOString();
    const dummyDescription = 'This is a test form created for debugging';
    const dummyCategory = 'Admin';
    
    // Prepare form data
    const formData = {
      title: dummyTitle,
      description: dummyDescription,
      category: dummyCategory,
      schema_user: {},
      schema_non_financial: { fields: [] },
      schema_financial: {},
      schema_document: {},
      schema_approver: {},
      created_by: 'system'
    };
    
    // Try schema-qualified insert
    try {
      const { data, error } = await supabaseAdmin
        .schema('dnexforms')
        .from('forms')
        .insert([formData])
        .select('id, title, created_at');
      
      if (error) {
        return NextResponse.json({
          success: false,
          message: 'Failed to insert test form',
          error: error.message,
          details: {
            code: error.code,
            message: error.message,
            hint: error.hint,
            details: error.details
          }
        }, { status: 500 });
      }
      
      return NextResponse.json({
        success: true,
        message: 'Test form created successfully',
        form: data[0]
      });
    } catch (error) {
      return NextResponse.json({
        success: false,
        message: 'Error creating test form',
        error: error instanceof Error ? error.message : String(error)
      }, { status: 500 });
    }
  } catch (error) {
    return NextResponse.json({
      success: false,
      message: 'Error in form creation test',
      error: error instanceof Error ? error.message : String(error)
    }, { status: 500 });
  }
} 