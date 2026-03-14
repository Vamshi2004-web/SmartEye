import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'nodejs';

import db from '@/lib/db';
import bcrypt from 'bcryptjs';

export async function POST(req: NextRequest) {
  try {
    const { email, password, name, role } = await req.json();

    if (!email || !password || !role) {
      return NextResponse.json({ success: false, message: 'Missing fields' }, { status: 400 });
    }

    const existing = db.prepare('SELECT 1 FROM users WHERE email = ?').get(email);
    if (existing) {
      return NextResponse.json({ success: false, message: 'Email already registered' }, { status: 409 });
    }

    const hash = await bcrypt.hash(password, 10);
    db.prepare('INSERT INTO users (email, password, name, role) VALUES (?,?,?,?)').run(
      email,
      hash,
      name || '',
      role,
    );

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('signup error', err);
    return NextResponse.json({ success: false, message: 'Internal error' }, { status: 500 });
  }
}
