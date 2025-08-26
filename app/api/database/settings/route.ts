import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';

// Get all settings
export async function GET() {
  try {
    const { data: settings, error } = await supabaseAdmin
      .schema('dnexforms')
      .from('settings')
      .select('*')
      .order('table_name');

    if (error) throw error;

    return NextResponse.json({ settings });
  } catch (error) {
    console.error('Error fetching settings:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to fetch settings' },
      { status: 500 }
    );
  }
}

// Add new setting
export async function POST(request: Request) {
  try {
    const { table_name, description } = await request.json();

    // Validate input
    if (!table_name) {
      return NextResponse.json(
        { error: 'Table name is required' },
        { status: 400 }
      );
    }

    // Check if table exists in database
    const { data: tableExists, error: tableCheckError } = await supabaseAdmin
      .schema('dnexforms')
      .from('tables')
      .select('table_name')
      .eq('table_name', table_name)
      .single();

    if (tableCheckError || !tableExists) {
      return NextResponse.json(
        { error: 'Table does not exist in the database' },
        { status: 400 }
      );
    }

    // Insert new setting
    const { data, error } = await supabaseAdmin
      .schema('dnexforms')
      .from('settings')
      .insert([
        {
          table_name,
          description,
          is_active: true
        }
      ])
      .select()
      .single();

    if (error) throw error;

    return NextResponse.json({ setting: data });
  } catch (error) {
    console.error('Error creating setting:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to create setting' },
      { status: 500 }
    );
  }
}

// Update setting
export async function PUT(request: Request) {
  try {
    const { id, description, is_active } = await request.json();

    if (!id) {
      return NextResponse.json(
        { error: 'Setting ID is required' },
        { status: 400 }
      );
    }

    const { data, error } = await supabaseAdmin
      .schema('dnexforms')
      .from('settings')
      .update({ description, is_active, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;

    return NextResponse.json({ setting: data });
  } catch (error) {
    console.error('Error updating setting:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to update setting' },
      { status: 500 }
    );
  }
}

// Delete setting
export async function DELETE(request: Request) {
  try {
    const { id } = await request.json();

    if (!id) {
      return NextResponse.json(
        { error: 'Setting ID is required' },
        { status: 400 }
      );
    }

    const { error } = await supabaseAdmin
      .schema('dnexforms')
      .from('settings')
      .delete()
      .eq('id', id);

    if (error) throw error;

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting setting:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to delete setting' },
      { status: 500 }
    );
  }
} 