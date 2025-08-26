import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';

/**
 * API route for testing database table operations
 * Tests CRUD operations on the forms table to diagnose permissions issues
 */
export async function GET(request: Request) {
  const results = {
    tests: {
      connection: { success: false, message: '', elapsed: 0 },
      read: { success: false, message: '', elapsed: 0 },
      write: { success: false, message: '', elapsed: 0 },
      delete: { success: false, message: '', elapsed: 0 }
    },
    details: {},
    timestamp: new Date().toISOString()
  };

  try {
    // Test 1: Test basic connection
    const start1 = performance.now();
    try {
      const { error: connectionError } = await supabaseAdmin.auth.getSession();
      const elapsed1 = performance.now() - start1;
      
      results.tests.connection = {
        success: !connectionError,
        message: connectionError ? `Connection failed: ${connectionError.message}` : 'Connection successful',
        elapsed: Math.round(elapsed1)
      };
      
      if (connectionError) {
        results.details = { connectionError };
        return NextResponse.json(results);
      }
    } catch (err) {
      const elapsed1 = performance.now() - start1;
      results.tests.connection = {
        success: false,
        message: `Connection error: ${err instanceof Error ? err.message : String(err)}`,
        elapsed: Math.round(elapsed1)
      };
      results.details = { connectionError: err };
      return NextResponse.json(results);
    }

    // Test 2: Try to read from forms table
    const start2 = performance.now();
    const { data: readData, error: readError } = await supabaseAdmin
      .from('dnexforms.forms')
      .select('id, title, created_at')
      .limit(1);
    const elapsed2 = performance.now() - start2;

    results.tests.read = {
      success: !readError,
      message: readError ? 
        `Read failed: ${readError.message} (code: ${readError.code})` : 
        `Read successful, found ${readData?.length || 0} records`,
      elapsed: Math.round(elapsed2)
    };

    if (readError) {
      results.details = { ...results.details, readError };
      return NextResponse.json(results);
    }

    // Test 3: Try to write a test record
    const testId = `test-${Date.now()}`;
    const start3 = performance.now();
    
    const { data: writeData, error: writeError } = await supabaseAdmin
      .from('dnexforms.forms')
      .insert({
        title: `Test Form ${testId}`,
        description: 'This is a test form for diagnostics',
        category: 'admin',
        schema_user: {},
        created_by: '00000000-0000-0000-0000-000000000000'
      })
      .select()
      .single();
    
    const elapsed3 = performance.now() - start3;
    
    results.tests.write = {
      success: !writeError,
      message: writeError ? 
        `Write failed: ${writeError.message} (code: ${writeError.code})` : 
        'Write successful',
      elapsed: Math.round(elapsed3)
    };

    if (writeError) {
      results.details = { ...results.details, writeError };
      return NextResponse.json(results);
    }

    // Test 4: Try to delete the test record
    const recordId = writeData?.id;
    
    if (recordId) {
      const start4 = performance.now();
      const { error: deleteError } = await supabaseAdmin
        .from('dnexforms.forms')
        .delete()
        .eq('id', recordId);
      const elapsed4 = performance.now() - start4;
      
      results.tests.delete = {
        success: !deleteError,
        message: deleteError ? 
          `Delete failed: ${deleteError.message} (code: ${deleteError.code})` : 
          'Delete successful',
        elapsed: Math.round(elapsed4)
      };
      
      if (deleteError) {
        results.details = { ...results.details, deleteError };
      }
    } else {
      results.tests.delete = {
        success: false,
        message: 'Delete skipped - no record ID available',
        elapsed: 0
      };
    }

    return NextResponse.json(results);
  } catch (error) {
    console.error('Error during table test:', error);
    return NextResponse.json({
      ...results,
      error: error instanceof Error ? error.message : 'Unknown error',
      stack: error instanceof Error ? error.stack : undefined
    }, { status: 500 });
  }
} 