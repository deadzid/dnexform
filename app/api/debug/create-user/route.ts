import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';

export async function POST(request: Request) {
  try {
    const { userId, email, role = 'admin' } = await request.json();

    if (!userId || !email) {
      return NextResponse.json({
        success: false,
        message: 'User ID and email are required',
      }, { status: 400 });
    }

    // Check if user already exists
    const { data: existingUser, error: checkError } = await supabaseAdmin
      .from('dnexforms.users')
      .select('id')
      .eq('id', userId)
      .maybeSingle();

    if (checkError) {
      return NextResponse.json({
        success: false,
        message: 'Error checking existing user',
        error: checkError.message,
      }, { status: 500 });
    }

    if (existingUser) {
      return NextResponse.json({
        success: false,
        message: 'User already exists',
        user: existingUser,
      }, { status: 409 });
    }

    // Create the user
    const now = new Date().toISOString();
    const { data: newUser, error: insertError } = await supabaseAdmin
      .from('dnexforms.users')
      .insert({
        id: userId,
        email,
        role,
        created_at: now,
        updated_at: now,
      })
      .select()
      .single();

    if (insertError) {
      return NextResponse.json({
        success: false,
        message: 'Failed to create user',
        error: insertError.message,
      }, { status: 500 });
    }

    // Also try using the direct SQL method as a fallback
    let sqlResult = null;
    if (!newUser) {
      const sql = `
        INSERT INTO dnexforms.users (
          id, email, role, created_at, updated_at
        ) VALUES (
          '${userId}', 
          '${email.replace(/'/g, "''")}', 
          '${role.replace(/'/g, "''")}', 
          NOW(), 
          NOW()
        ) RETURNING id, email, role, created_at;
      `;
      
      const { data, error } = await supabaseAdmin.rpc('execute_sql', {
        query_text: sql
      });
      
      sqlResult = { data, error };
    }

    return NextResponse.json({
      success: true,
      message: 'User created successfully',
      user: newUser,
      sqlResult: sqlResult,
    });
  } catch (error) {
    console.error('Error creating user:', error);
    return NextResponse.json({
      success: false,
      message: 'Failed to create user',
      error: error instanceof Error ? error.message : 'Unknown error',
    }, { status: 500 });
  }
} 