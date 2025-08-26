import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  // Static list of tables in the dnexforms schema
  const tableNames = [
    'admin_settings',
    'forms',
    'forms_approval',
    'forms_submission_comments',
    'forms_submissions',
    'users',
    'users_profiles',
    'users_sessions',
    'webhook_configs'
  ];
  return NextResponse.json({ success: true, tables: tableNames });
} 