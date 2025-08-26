import { NextRequest, NextResponse } from 'next/server';

/**
 * Webhook endpoint for testing. Accepts POST requests and logs the payload.
 */
export async function POST(req: NextRequest) {
  try {
    const data = await req.json();
    // For testing: log the payload
    console.log('Webhook received:', data);
    return NextResponse.json({ success: true, received: data });
  } catch (error) {
    console.error('Webhook error:', error);
    return NextResponse.json({ success: false, error: 'Invalid payload or server error.' }, { status: 400 });
  }
} 