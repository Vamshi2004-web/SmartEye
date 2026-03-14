import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'nodejs';

import db from '@/lib/db';

export async function GET(req: NextRequest) {
  try {
    const url      = new URL(req.url);
    const email    = url.searchParams.get('email');
    const section  = url.searchParams.get('section');
    const subject  = url.searchParams.get('subject');

    // Check if a specific faculty is already registered (used by frontend on load)
    if (email) {
      const faculty = db.prepare('SELECT * FROM faculties WHERE email = ?').get(email) as any;
      if (faculty) {
        // Also fetch their section-subject assignments
        const assignments = db
          .prepare('SELECT section, subject FROM faculty_subjects WHERE faculty_email = ?')
          .all(email);
        return NextResponse.json({
          success: true,
          registered: true,
          faculty: { ...faculty, facultySubjects: assignments },
        });
      }
      return NextResponse.json({ success: true, registered: false, faculty: null });
    }

    // Get all faculties for a specific section+subject (used by attendance system)
    if (section && subject) {
      const faculties = db
        .prepare(`
          SELECT f.* FROM faculties f
          INNER JOIN faculty_subjects fs ON fs.faculty_email = f.email
          WHERE fs.section = ? AND fs.subject = ?
        `)
        .all(section, subject);
      return NextResponse.json({ success: true, faculties });
    }

    // Return all faculties
    const all = db.prepare('SELECT * FROM faculties').all();
    return NextResponse.json({ success: true, faculties: all });
  } catch (err) {
    console.error('register-faculty GET error', err);
    return NextResponse.json({ success: false, message: 'Internal error' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const {
      faculty_id,
      full_name,
      email,
      department,
      specialization,
      sectionsubject,
      phone,
      address,
      office,
    } = await req.json();

    if (!faculty_id || !full_name || !email) {
      return NextResponse.json({ success: false, message: 'Missing fields' }, { status: 400 });
    }

    // ── Check if already registered by email ──
    const existingByEmail = db
      .prepare('SELECT * FROM faculties WHERE email = ?')
      .get(email) as any;

    if (existingByEmail) {
      return NextResponse.json(
        {
          success: false,
          alreadyRegistered: true,
          message: `You are already registered with Faculty ID ${existingByEmail.faculty_id}.`,
        },
        { status: 409 }
      );
    }

    // ── Check if faculty_id is taken by a different email ──
    const existingById = db
      .prepare('SELECT * FROM faculties WHERE faculty_id = ?')
      .get(faculty_id) as any;

    if (existingById) {
      return NextResponse.json(
        {
          success: false,
          message: `Faculty ID ${faculty_id} is already registered by another faculty member.`,
        },
        { status: 409 }
      );
    }

    // ── Parse section-subject pairs ──
    let pairs: { section: string; subject: string }[] = [];
    try {
      pairs = typeof sectionsubject === 'string' ? JSON.parse(sectionsubject) : sectionsubject || [];
    } catch {
      pairs = [];
    }

    // ── Insert faculty record ──
    db.prepare(
      `INSERT INTO faculties
        (faculty_id, full_name, email, department, specialization, sectionsubject, phone, address, office)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      faculty_id,
      full_name,
      email,
      department    || '',
      specialization || '',
      JSON.stringify(pairs),
      phone   || '',
      address || '',
      office  || '',
    );

    // ── Insert section-subject pairs into faculty_subjects table ──
    const insertPair = db.prepare(
      `INSERT OR IGNORE INTO faculty_subjects (faculty_email, section, subject)
       VALUES (?, ?, ?)`
    );
    const insertMany = db.transaction((pairList: { section: string; subject: string }[]) => {
      pairList.forEach((p) => insertPair.run(email, p.section, p.subject));
    });
    insertMany(pairs);

    return NextResponse.json({ success: true, message: 'Registration successful' });
  } catch (err) {
    console.error('register-faculty POST error', err);
    return NextResponse.json({ success: false, message: 'Internal error' }, { status: 500 });
  }
}

// ── PUT: update faculty profile after registration ──
export async function PUT(req: NextRequest) {
  try {
    const {
      email,
      full_name,
      department,
      specialization,
      sectionsubject,
      phone,
      address,
      office,
    } = await req.json();

    if (!email) {
      return NextResponse.json({ success: false, message: 'Email is required' }, { status: 400 });
    }

    const existing = db.prepare('SELECT * FROM faculties WHERE email = ?').get(email) as any;
    if (!existing) {
      return NextResponse.json(
        { success: false, message: 'Faculty not found. Please register first.' },
        { status: 404 }
      );
    }

    // ── Parse section-subject pairs ──
    let pairs: { section: string; subject: string }[] = [];
    try {
      pairs = typeof sectionsubject === 'string' ? JSON.parse(sectionsubject) : sectionsubject || [];
    } catch {
      pairs = [];
    }

    // ── Update faculty record ──
    db.prepare(
      `UPDATE faculties
       SET full_name = ?, department = ?, specialization = ?, sectionsubject = ?,
           phone = ?, address = ?, office = ?
       WHERE email = ?`
    ).run(
      full_name      || '',
      department     || '',
      specialization || '',
      JSON.stringify(pairs),
      phone   || '',
      address || '',
      office  || '',
      email,
    );

    // ── Sync faculty_subjects table — delete old, insert new ──
    db.prepare('DELETE FROM faculty_subjects WHERE faculty_email = ?').run(email);
    const insertPair = db.prepare(
      `INSERT OR IGNORE INTO faculty_subjects (faculty_email, section, subject)
       VALUES (?, ?, ?)`
    );
    const syncPairs = db.transaction((pairList: { section: string; subject: string }[]) => {
      pairList.forEach((p) => insertPair.run(email, p.section, p.subject));
    });
    syncPairs(pairs);

    return NextResponse.json({ success: true, message: 'Profile updated successfully' });
  } catch (err) {
    console.error('register-faculty PUT error', err);
    return NextResponse.json({ success: false, message: 'Internal error' }, { status: 500 });
  }
}