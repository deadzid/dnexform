import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';

export async function POST(request: Request) {
  try {
    const { tableName } = await request.json();

    if (!tableName) {
      return NextResponse.json(
        { success: false, error: 'Table name is required' },
        { status: 400 }
      );
    }

    // Try to query the table directly with a count
    const { count, error } = await supabaseAdmin
      .schema('dnexforms')
      .from(tableName)
      .select('*', { count: 'exact', head: true });

    // If there's no error, the table exists
    return NextResponse.json({
      success: true,
      exists: !error
    });
  } catch (error) {
    console.error('Error checking table existence:', error);
    return NextResponse.json(
      { 
        success: false, 
        error: error instanceof Error ? error.message : 'Failed to check table existence' 
      },
      { status: 500 }
    );
  }
} 