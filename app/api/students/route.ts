import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'nodejs';

import db from '@/lib/db';

// GET - fetch all students
export async function GET(req: NextRequest) {
  try {
    const students = db.prepare('SELECT id, roll_no, full_name, email, section, branch, phone, address FROM students').all();
    return NextResponse.json({ success: true, students });
  } catch (err) {
    console.error('Error fetching students:', err);
    return NextResponse.json({ success: false, message: 'Internal error' }, { status: 500 });
  }
}

