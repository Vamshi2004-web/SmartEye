import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';

export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  try {
    const anns = db.prepare('SELECT * FROM announcements ORDER BY date DESC').all();
    return NextResponse.json({ success: true, announcements: anns });
  } catch (err) {
    console.error('announcements GET error', err);
    return NextResponse.json({ success: false, message: 'Internal error' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const { title, description, category, faculty } = await req.json();
    const date = new Date().toISOString().split('T')[0];
    db.prepare(
      'INSERT INTO announcements (title, description, category, faculty, date) VALUES (?,?,?,?,?)'
    ).run(title || '', description || '', category || '', faculty || '', date);
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('announcements POST error', err);
    return NextResponse.json({ success: false, message: 'Internal error' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const url = new URL(req.url);
    const id = url.searchParams.get('id');
    if (!id) {
      return NextResponse.json({ success: false, message: 'id required' }, { status: 400 });
    }
    db.prepare('DELETE FROM announcements WHERE id = ?').run(id);
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('announcements DELETE error', err);
    return NextResponse.json({ success: false, message: 'Internal error' }, { status: 500 });
  }
}
