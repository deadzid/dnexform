import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { verifyPassword, hashPassword } from '@/lib/auth';
import crypto from 'crypto';

// Route segment config
export const dynamic = 'force-dynamic';
export const runtime = 'nodejs'; // Use Node.js runtime explicitly

/**
 * POST /api/auth/login
 * Authenticates a user and creates a session token.
 * Uses the dnexforms schema tables directly.
 */
export async function POST(request: Request) {
  try {
    let email, password;
    if (request.headers.get('content-type')?.includes('application/json')) {
      ({ email, password } = await request.json());
    } else {
      const formData = await request.formData();
      email = formData.get('email');
      password = formData.get('password');
    }

    // Input validation
    if (!email || !password) {
      return NextResponse.json(
        { error: 'Email and password are required' },
        { status: 400 }
      );
    }

    // Query user by email from dnexforms.users table
    const { data: user, error: userError } = await supabaseAdmin
      .schema('dnexforms')
      .from('users')
      .select('id, email, password_hash, role, salt')
      .eq('email', email)
      .single();

    // Debug log user record (mask sensitive info)
    if (user) {
      console.log('[LOGIN DEBUG] User found:', {
        id: user.id,
        email: user.email,
        password_hash: user.password_hash ? user.password_hash.substring(0, 8) + '...' : null,
        salt: user.salt ? user.salt.substring(0, 8) + '...' : null,
        role: user.role
      });
    } else {
      console.log('[LOGIN DEBUG] No user found for email:', email);
    }

    if (userError || !user) {
      console.error('User lookup error:', userError);
      return NextResponse.json(
        { error: 'Invalid credentials' },
        { status: 401 }
      );
    }

    // Verify password (only scrypt/crypto)
    let isValidPassword = false;
    if (user.salt) {
      isValidPassword = await verifyPassword(password, user.password_hash, user.salt);
      console.log('[LOGIN DEBUG] verifyPassword result:', isValidPassword);
    }
    if (!isValidPassword) {
      return NextResponse.json(
        { error: 'Invalid credentials' },
        { status: 401 }
      );
    }

    // Generate session token and expiration
    const sessionToken = crypto.randomUUID();
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 1); // 1 day from now (absolute expiry)

    // Create session directly in users_sessions table
    const { error: sessionError } = await supabaseAdmin
      .schema('dnexforms')
      .from('users_sessions')
      .insert([
        {
          token: sessionToken,
          user_id: user.id,
          expires_at: expiresAt.toISOString(),
          created_at: new Date().toISOString()
        }
      ]);

    if (sessionError) {
      console.error('Session creation error:', sessionError);
      return NextResponse.json(
        { error: 'Failed to create session' },
        { status: 500 }
      );
    }

    // Determine redirect URL based on user role
    let redirectPath = '/login/login-info';
    if (user.role === 'user') redirectPath = '/user';
    else if (user.role === 'approver') redirectPath = '/approver';
    else if (user.role === 'admin') redirectPath = '/admin';
    else if (user.role === 'new') redirectPath = '/new';

    // Use NEXT_PUBLIC_BASE_URL in production, else use request origin
    let baseUrl;
    if (process.env.NEXT_PUBLIC_BASE_URL && process.env.NODE_ENV === 'production') {
      baseUrl = process.env.NEXT_PUBLIC_BASE_URL;
      if (!baseUrl.startsWith('http')) {
        baseUrl = 'https://' + baseUrl.replace(/^\/+/, '');
      }
    } else {
      const url = new URL(request.url);
      baseUrl = url.origin;
    }
    const response = NextResponse.redirect(new URL(redirectPath, baseUrl), 303);

    // Set session cookie with secure defaults
    response.cookies.set('session_token', sessionToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      expires: expiresAt,
      path: '/',
      maxAge: 7 * 24 * 60 * 60, // 7 days in seconds
    });

    return response;

  } catch (error) {
    console.error('Login error:', error);
    return NextResponse.json(
      { error: 'An unexpected error occurred' },
      { status: 500 }
    );
  }
} 