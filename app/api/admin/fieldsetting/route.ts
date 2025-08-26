import { NextRequest, NextResponse } from 'next/server';
import { promises as fs } from 'fs';
import path from 'path';

const settingsPath = path.join(process.cwd(), 'app/admin/fieldsetting/fieldSettings.json');

export async function GET() {
  try {
    const data = await fs.readFile(settingsPath, 'utf-8');
    return NextResponse.json(JSON.parse(data));
  } catch (err) {
    return NextResponse.json({ error: 'Could not read settings', details: String(err) }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  // TODO: Replace with real admin check
  const isAdmin = true; // Replace with real session/role check
  if (!isAdmin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  try {
    const body = await req.json();
    await fs.writeFile(settingsPath, JSON.stringify(body, null, 2), 'utf-8');
    return NextResponse.json({ success: true });
  } catch (err) {
    return NextResponse.json({ error: 'Could not write settings', details: String(err) }, { status: 500 });
  }
} 