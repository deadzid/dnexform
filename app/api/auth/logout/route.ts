import { NextRequest, NextResponse } from 'next/server';
import { invalidateSession } from '@/lib/auth';

/**
 * POST /api/auth/logout
 * Invalidates a user's session and clears the session cookie.
 */
export async function POST(req: NextRequest) {
  try {
    // Get the session token from cookies
    const sessionToken = req.cookies.get('session_token')?.value;
    
    if (sessionToken) {
      // Invalidate the session in the database
      await invalidateSession(sessionToken);
    }
    
    // Use env base URL in production, fallback to req.url
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || req.url;
    // Create a response that redirects to login
    const response = NextResponse.redirect(new URL('/login', baseUrl));
    
    // Clear the session cookie
    response.cookies.delete('session_token');
    
    return response;
  } catch (err) {
    console.error('Logout error:', err);
    
    // Use env base URL in production, fallback to req.url
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || req.url;
    // If there's an error, still try to clear cookies and redirect
    const errorResponse = NextResponse.redirect(new URL('/login', baseUrl));
    errorResponse.cookies.delete('session_token');
    
    return errorResponse;
  }
} 