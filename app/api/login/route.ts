import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'nodejs';

import db from '@/lib/db';
import bcrypt from 'bcryptjs';

export async function POST(req: NextRequest) {
  try {
    const { email, password, role } = await req.json();

    if (!email || !password || !role) {
      return NextResponse.json({ success: false, message: 'Missing fields' }, { status: 400 });
    }

    const row = db.prepare('SELECT * FROM users WHERE email = ? AND role = ?').get(email, role) as any;
    if (!row) {
      return NextResponse.json({ success: false, message: 'User not found' }, { status: 401 });
    }

    const valid = await bcrypt.compare(password, row.password);
    if (!valid) {
      return NextResponse.json({ success: false, message: 'Invalid credentials' }, { status: 401 });
    }

    // Base user object (same as before)
    const user: Record<string, any> = {
      email: row.email,
      name: row.name,
      role: row.role,
    };

    // ── Attach student or faculty profile so components like
    //    StudentReports can access user.student.roll_no directly ──
    if (role === 'student') {
      const student = db
        .prepare('SELECT * FROM students WHERE email = ?')
        .get(email) as any;

      if (student) {
        // Remove sensitive fields if any, attach full profile
        user.student = {
          roll_no:   student.roll_no,
          full_name: student.full_name,
          email:     student.email,
          section:   student.section,
          branch:    student.branch,
          phone:     student.phone,
          address:   student.address,
        };
      } else {
        // Student exists in users table but not yet in students table
        // Return null so the frontend can show "complete registration"
        user.student = null;
      }
    }

    if (role === 'faculty') {
      const faculty = db
        .prepare('SELECT * FROM faculties WHERE email = ?')
        .get(email) as any;

      if (faculty) {
        user.faculty = {
          faculty_id:       faculty.faculty_id,
          full_name:        faculty.full_name,
          email:            faculty.email,
          department:       faculty.department,
          specialization:   faculty.specialization,
          section_assigned: faculty.section_assigned,
          subject:          faculty.subject,
          phone:            faculty.phone,
          address:          faculty.address,
          office:           faculty.office,
        };
      } else {
        user.faculty = null;
      }
    }

    return NextResponse.json({ success: true, user });
  } catch (err) {
    console.error('login error', err);
    return NextResponse.json({ success: false, message: 'Internal error' }, { status: 500 });
  }
}