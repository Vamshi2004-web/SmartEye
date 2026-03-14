import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';

export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  try {
    const url = new URL(req.url);
    const section = url.searchParams.get('section');
    const day = url.searchParams.get('day');

    let query = 'SELECT * FROM timetable';
    let params: any[] = [];

    if (section && day) {
      query += ' WHERE section = ? AND day = ?';
      params = [section, day];
    } else if (section) {
      query += ' WHERE section = ?';
      params = [section];
    } else if (day) {
      query += ' WHERE day = ?';
      params = [day];
    }

    query += ' ORDER BY startTime';

    const items = db.prepare(query).all(...params);
    return NextResponse.json({ success: true, timetable: items });
  } catch (err) {
    console.error('timetable GET error', err);
    return NextResponse.json({ success: false, message: 'Internal error' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const { day, subject, section, startTime, endTime, room } = await req.json();
    db.prepare(
      `INSERT INTO timetable (day, subject, section, startTime, endTime, room)
       VALUES (?,?,?,?,?,?)`
    ).run(day, subject, section, startTime, endTime, room);
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('timetable POST error', err);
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
    db.prepare('DELETE FROM timetable WHERE id = ?').run(id);
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('timetable DELETE error', err);
    return NextResponse.json({ success: false, message: 'Internal error' }, { status: 500 });
  }
}
