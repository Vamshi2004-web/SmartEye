import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'nodejs';

import db from '@/lib/db';

export async function GET(req: NextRequest) {
  try {
    const url = new URL(req.url);
    const section = url.searchParams.get('section');
    const email   = url.searchParams.get('email');

    // Check if a specific student is already registered (used by frontend on load)
    if (email) {
      const student = db.prepare('SELECT * FROM students WHERE email = ?').get(email);
      return NextResponse.json({ success: true, registered: !!student, student: student || null });
    }

    if (section) {
      const students = db.prepare('SELECT * FROM students WHERE section = ?').all(section);
      return NextResponse.json({ success: true, students });
    }

    const all = db.prepare('SELECT * FROM students').all();
    return NextResponse.json({ success: true, students: all });
  } catch (err) {
    console.error('register-student GET error', err);
    return NextResponse.json({ success: false, message: 'Internal error' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const { roll_no, full_name, email, section, branch, phone, address } = await req.json();

    if (!roll_no || !full_name || !email) {
      return NextResponse.json({ success: false, message: 'Missing fields' }, { status: 400 });
    }

    // ── Check if already registered by email ──
    const existingByEmail = db
      .prepare('SELECT * FROM students WHERE email = ?')
      .get(email) as any;

    if (existingByEmail) {
      return NextResponse.json(
        {
          success: false,
          alreadyRegistered: true,
          message: `You are already registered with roll number ${existingByEmail.roll_no}.`,
        },
        { status: 409 }
      );
    }

    // ── Check if roll_no is taken by a different email ──
    const existingByRoll = db
      .prepare('SELECT * FROM students WHERE roll_no = ?')
      .get(roll_no) as any;

    if (existingByRoll) {
      return NextResponse.json(
        {
          success: false,
          message: `Roll number ${roll_no} is already registered by another student.`,
        },
        { status: 409 }
      );
    }

    // ── Safe to insert ──
    db.prepare(
      `INSERT INTO students (roll_no, full_name, email, section, branch, phone, address)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    ).run(roll_no, full_name, email, section || '', branch || '', phone || '', address || '');

    return NextResponse.json({ success: true, message: 'Registration successful' });
  } catch (err) {
    console.error('register-student error', err);
    return NextResponse.json({ success: false, message: 'Internal error' }, { status: 500 });
  }
}

// ── PUT: allow students to update their own profile after registration ──
export async function PUT(req: NextRequest) {
  try {
    const { email, full_name, section, branch, phone, address } = await req.json();

    if (!email) {
      return NextResponse.json({ success: false, message: 'Email is required' }, { status: 400 });
    }

    const existing = db.prepare('SELECT * FROM students WHERE email = ?').get(email);
    if (!existing) {
      return NextResponse.json(
        { success: false, message: 'Student not found. Please register first.' },
        { status: 404 }
      );
    }

    db.prepare(
      `UPDATE students
       SET full_name = ?, section = ?, branch = ?, phone = ?, address = ?
       WHERE email = ?`
    ).run(full_name || '', section || '', branch || '', phone || '', address || '', email);

    return NextResponse.json({ success: true, message: 'Profile updated successfully' });
  } catch (err) {
    console.error('register-student PUT error', err);
    return NextResponse.json({ success: false, message: 'Internal error' }, { status: 500 });
  }
}