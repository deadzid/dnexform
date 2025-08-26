import { NextRequest, NextResponse } from 'next/server';
import { executeDirectQuery } from '@/lib/database';

/**
 * API endpoint for testing API functionality
 * This endpoint allows testing various API endpoints from a central location
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { endpoint, method = 'GET', payload } = body;
    
    if (!endpoint) {
      return NextResponse.json({
        success: false,
        message: 'Endpoint URL is required'
      }, { status: 400 });
    }
    
    let url = endpoint;
    
    // If it's a relative endpoint, add the base URL
    if (!url.startsWith('http')) {
      // Use the request's origin as the base URL
      const baseUrl = request.nextUrl.origin;
      url = `${baseUrl}${url.startsWith('/') ? '' : '/'}${url}`;
    }
    
    // Prepare fetch options
    const options: RequestInit = {
      method,
      headers: {
        'Content-Type': 'application/json',
      }
    };
    
    // Add payload for POST, PUT, PATCH
    if (['POST', 'PUT', 'PATCH'].includes(method) && payload) {
      options.body = JSON.stringify(payload);
    }
    
    // Execute the request
    const start = Date.now();
    const response = await fetch(url, options);
    const elapsed = Date.now() - start;
    
    // Parse the response
    let responseData;
    const contentType = response.headers.get('content-type');
    
    if (contentType && contentType.includes('application/json')) {
      responseData = await response.json();
    } else {
      responseData = await response.text();
    }
    
    return NextResponse.json({
      success: true,
      endpoint,
      method,
      statusCode: response.status,
      statusText: response.statusText,
      data: responseData,
      headers: Object.fromEntries(response.headers.entries()),
      elapsed: `${elapsed}ms`,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error in API test:', error);
    return NextResponse.json({
      success: false,
      message: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
} 