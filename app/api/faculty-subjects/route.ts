import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'nodejs';

import db from '@/lib/db';

// GET - fetch all subjects for a faculty
export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const email = url.searchParams.get('email');
  
  if (!email) {
    return NextResponse.json({ success: false, message: 'Email is required' }, { status: 400 });
  }

  try {
    const subjects = db.prepare(
      'SELECT section, subject FROM faculty_subjects WHERE faculty_email = ?'
    ).all(email);
    
    return NextResponse.json({ success: true, subjects });
  } catch (err) {
    console.error('Error fetching faculty subjects:', err);
    return NextResponse.json({ success: false, message: 'Internal error' }, { status: 500 });
  }
}

// POST - add a section-subject pair
export async function POST(req: NextRequest) {
  try {
    const { email, section, subject } = await req.json();

    if (!email || !section || !subject) {
      return NextResponse.json({ success: false, message: 'Missing fields' }, { status: 400 });
    }

    db.prepare(
      'INSERT OR REPLACE INTO faculty_subjects (faculty_email, section, subject) VALUES (?, ?, ?)'
    ).run(email, section, subject);

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('Error adding faculty subject:', err);
    return NextResponse.json({ success: false, message: 'Internal error' }, { status: 500 });
  }
}

// DELETE - remove a section-subject pair
export async function DELETE(req: NextRequest) {
  try {
    const { email, section, subject } = await req.json();

    if (!email || !section || !subject) {
      return NextResponse.json({ success: false, message: 'Missing fields' }, { status: 400 });
    }

    db.prepare(
      'DELETE FROM faculty_subjects WHERE faculty_email = ? AND section = ? AND subject = ?'
    ).run(email, section, subject);

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('Error removing faculty subject:', err);
    return NextResponse.json({ success: false, message: 'Internal error' }, { status: 500 });
  }
}

