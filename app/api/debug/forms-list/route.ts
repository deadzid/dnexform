import { NextResponse } from 'next/server';
import { executeDirectQuery } from '@/lib/database';
import { supabaseAdmin } from '@/lib/supabaseAdmin';

/**
 * API route to retrieve all forms from the database
 */
export async function GET() {
  try {
    // Try using direct Supabase admin client first (more reliable)
    try {
      const { data, error } = await supabaseAdmin
        .from('dnexforms.forms')
        .select('id, title, description, category, status, version, created_at, updated_at')
        .order('title');
      
      if (!error) {
        return NextResponse.json({
          success: true,
          forms: data,
          method: 'supabase_admin_client'
        });
      }
    } catch (supabaseError) {
      console.error('Supabase admin client query failed:', supabaseError);
    }
    
    // Fall back to raw SQL query if Supabase client fails
    const query = `
      SELECT 
        id, 
        title, 
        description, 
        category, 
        status,
        version,
        created_at, 
        updated_at
      FROM 
        dnexforms.forms 
      ORDER BY 
        title
    `;
    
    const result = await executeDirectQuery(query);
    
    if (result.error) {
      return NextResponse.json({
        success: false,
        message: 'Failed to retrieve forms',
        error: result
      }, { status: 500 });
    }
    
    return NextResponse.json({
      success: true,
      forms: result.data,
      method: 'direct_query'
    });
  } catch (err) {
    console.error('Error retrieving forms:', err);
    return NextResponse.json({
      success: false,
      message: 'An error occurred while retrieving forms',
      error: err instanceof Error ? err.message : String(err)
    }, { status: 500 });
  }
} 