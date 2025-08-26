export const runtime = 'nodejs';
import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { hashPassword } from '@/lib/auth';

/**
 * POST /api/auth/register
 * Registers a new user.
 * Uses the dnexforms.users table for user registration.
 */
export async function POST(req: NextRequest) {
  const debug: any = {};
  
  // Connection check: try a simple select
  const test = await supabaseAdmin.schema('dnexforms').from('users').select('*').limit(1);
  debug.connectionTest = {
    success: !test.error,
    error: test.error ? test.error.message : null
  };
  
  if (test.error) {
    console.error('Supabase connection test failed:', test.error);
    return NextResponse.json({ 
      error: 'Supabase connection or table access failed.', 
      details: test.error,
      debug
    }, { status: 500 });
  }
  
  try {
    const { email, password } = await req.json();
    debug.requestFields = { 
      email: email ? 'provided' : 'missing', 
      password: password ? 'provided' : 'missing',
    };
    
    if (!email || !password) {
      return NextResponse.json({ 
        error: 'Email and password are required.',
        debug
      }, { status: 400 });
    }
    // Always set role to 'new' for registration
    const role = 'new';
    
    // Check if user exists
    const existingCheck = await supabaseAdmin
      .schema('dnexforms')
      .from('users')
      .select('id')
      .eq('email', email)
      .single();
      
    debug.existingUserCheck = {
      error: existingCheck.error ? existingCheck.error.message : null,
      found: !!existingCheck.data
    };
    
    if (existingCheck.data) {
      return NextResponse.json({ 
        error: 'Email already registered.',
        debug
      }, { status: 409 });
    }
    
    // Hash password
    const { salt, hash } = await hashPassword(password);
    debug.hashPassword = {
      salt: salt ? '(generated)' : '(null)',
      hash: hash ? '(generated)' : '(null)',
      hashLength: hash ? hash.length : 0
    };
    debug.input = {
      email,
      password: password ? '***' : '(missing)'
    };
    if (!hash) {
      console.error('Password hash is null or empty!', { email, salt, hash });
    }
    
    // Insert all required fields
    const response = await supabaseAdmin
      .schema('dnexforms')
      .from('users')
      .insert([
        {
          email,
          password_hash: hash,
          salt,
          role,
          embedded_vector: null,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        },
      ]);
      
    debug.insertResponse = {
      error: response.error ? {
        code: response.error.code,
        message: response.error.message,
        details: response.error.details
      } : null,
      success: !response.error
    };
    
    if (response.error) {
      // Log and return the full response for debugging
      console.error('Supabase registration error:', response.error);
      return NextResponse.json({ 
        error: 'Registration failed.', 
        details: response.error,
        debug
      }, { status: 500 });
    }
    
    return NextResponse.json({ 
      success: true,
      debug
    });
  } catch (err) {
    console.error('Registration error:', err);
    debug.serverError = err instanceof Error ? err.message : String(err);
    
    return NextResponse.json({ 
      error: 'Server error.', 
      details: err instanceof Error ? err.message : String(err),
      debug
    }, { status: 500 });
  }
} 