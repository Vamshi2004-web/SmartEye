import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'nodejs';

import db from '@/lib/db';

export async function GET(req: NextRequest) {
  const url   = new URL(req.url);
  const email = url.searchParams.get('email');

  if (!email) {
    return NextResponse.json({ success: false, message: 'Email is required' }, { status: 400 });
  }

  const user = db.prepare('SELECT email, name, role FROM users WHERE email = ?').get(email) as any;
  if (!user) {
    return NextResponse.json({ success: false, message: 'User not found' }, { status: 404 });
  }

  let extra: Record<string, any> = {};

  if (user.role === 'student') {
    const student = db.prepare('SELECT * FROM students WHERE email = ?').get(email);
    if (student) extra.student = student;

  } else if (user.role === 'faculty') {
    const faculty = db.prepare('SELECT * FROM faculties WHERE email = ?').get(email) as any;
    if (faculty) {
      extra.faculty = faculty;

      // Always read pairs from faculty_subjects table (source of truth)
      const pairs = db
        .prepare('SELECT section, subject FROM faculty_subjects WHERE faculty_email = ? ORDER BY section, subject')
        .all(email);

      extra.facultySubjects = pairs;

      // Fallback: if faculty_subjects is empty, try parsing sectionsubject JSON
      if (pairs.length === 0 && faculty.sectionsubject) {
        try {
          const parsed = JSON.parse(faculty.sectionsubject);
          if (Array.isArray(parsed) && parsed.length > 0) {
            extra.facultySubjects = parsed;
            // Backfill faculty_subjects table so future reads are consistent
            const insert = db.prepare(
              'INSERT OR IGNORE INTO faculty_subjects (faculty_email, section, subject) VALUES (?, ?, ?)'
            );
            const backfill = db.transaction((list: any[]) => {
              list.forEach((p) => insert.run(email, p.section, p.subject));
            });
            backfill(parsed);
          }
        } catch (e) {
          console.error('Error parsing sectionsubject:', e);
          extra.facultySubjects = [];
        }
      }
    } else {
      extra.facultySubjects = [];
    }
  }

  return NextResponse.json({ success: true, user: { ...user, ...extra } });
}

export async function PUT(req: NextRequest) {
  try {
    const { email, name, ...rest } = await req.json();

    if (!email) {
      return NextResponse.json({ success: false, message: 'Email required' }, { status: 400 });
    }

    // ── Update users table ──
    if (name !== undefined) {
      db.prepare('UPDATE users SET name = ? WHERE email = ?').run(name || '', email);
    }

    // ── Update student profile ──
    if (rest?.student) {
      const s = rest.student;
      const existing = db.prepare('SELECT id FROM students WHERE email = ?').get(email);
      if (existing) {
        db.prepare(
          `UPDATE students
             SET full_name = ?, roll_no = ?, section = ?, branch = ?, phone = ?, address = ?
           WHERE email = ?`
        ).run(
          s.full_name  || '',
          s.roll_no    || '',
          s.section    || '',
          s.branch     || '',
          s.phone      || '',
          s.address    || '',
          email
        );
      }
    }

    // ── Update faculty profile ──
    if (rest?.faculty) {
      const f = rest.faculty;
      const existing = db.prepare('SELECT id FROM faculties WHERE email = ?').get(email);

      if (existing) {
        // Parse pairs from request
        let pairs: { section: string; subject: string }[] = [];
        try {
          pairs = typeof f.sectionsubject === 'string'
            ? JSON.parse(f.sectionsubject)
            : Array.isArray(f.sectionsubject) ? f.sectionsubject : [];
        } catch {
          pairs = [];
        }

        // Update faculties table
        db.prepare(
          `UPDATE faculties
             SET full_name = ?, faculty_id = ?, department = ?, specialization = ?,
                 sectionsubject = ?, phone = ?, address = ?, office = ?
           WHERE email = ?`
        ).run(
          f.full_name      || '',
          f.faculty_id     || '',
          f.department     || '',
          f.specialization || '',
          JSON.stringify(pairs),
          f.phone          || '',
          f.address        || '',
          f.office         || '',
          email
        );

        // ── Sync faculty_subjects table ──
        // Delete all existing pairs for this faculty then re-insert
        // This handles additions, deletions, and modifications in one shot
        db.prepare('DELETE FROM faculty_subjects WHERE faculty_email = ?').run(email);

        const insertPair = db.prepare(
          'INSERT OR IGNORE INTO faculty_subjects (faculty_email, section, subject) VALUES (?, ?, ?)'
        );
        const syncPairs = db.transaction((pairList: { section: string; subject: string }[]) => {
          pairList.forEach((p) => {
            if (p.section && p.subject) {
              insertPair.run(email, p.section.trim(), p.subject.trim());
            }
          });
        });
        syncPairs(pairs);
      }
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('user update error', err);
    return NextResponse.json({ success: false, message: 'Internal error' }, { status: 500 });
  }
}