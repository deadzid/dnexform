import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';

// Get database settings from admin_settings
export async function GET() {
  try {
    const { data, error } = await supabaseAdmin
      .schema('dnexforms')
      .from('admin_settings')
      .select('*')
      .eq('key', 'database_settings')
      .single();

    if (error) throw error;

    return NextResponse.json({
      success: true,
      value: data?.value || {
        tables: [],
        enabled: true
      }
    });
  } catch (error) {
    console.error('Error fetching database settings:', error);
    return NextResponse.json(
      { 
        success: false, 
        error: error instanceof Error ? error.message : 'Failed to fetch database settings' 
      },
      { status: 500 }
    );
  }
}

// Update database settings
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { tables, enabled } = body;

    // Validate input
    if (!Array.isArray(tables)) {
      return NextResponse.json(
        { success: false, error: 'Invalid tables data' },
        { status: 400 }
      );
    }

    // Update or insert settings
    const { error } = await supabaseAdmin
      .schema('dnexforms')
      .from('admin_settings')
      .upsert({
        key: 'database_settings',
        value: { tables, enabled },
        updated_at: new Date().toISOString()
      }, {
        onConflict: 'key'
      });

    if (error) throw error;

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error saving database settings:', error);
    return NextResponse.json(
      { 
        success: false, 
        error: error instanceof Error ? error.message : 'Failed to save database settings' 
      },
      { status: 500 }
    );
  }
} 