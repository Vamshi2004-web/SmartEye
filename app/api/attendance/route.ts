import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';

export const runtime = 'nodejs';

// ─── Types ────────────────────────────────────────────────────────────────────

interface AttendanceRecord {
  id: number;
  roll_no: string;
  date: string;
  status: string;
  section: string;
  subject: string;
  start_time: string;
  end_time: string;
  detection_time: string;
  late_threshold_minutes: number;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

/**
 * Validates a date string is in YYYY-MM-DD format and is a real date.
 */
function isValidDate(date: string): boolean {
  if (!date || typeof date !== 'string') return false;
  const regex = /^\d{4}-\d{2}-\d{2}$/;
  if (!regex.test(date)) return false;
  const d = new Date(date);
  return d instanceof Date && !isNaN(d.getTime());
}

/**
 * Validates a time string is in HH:MM format.
 */
function isValidTime(time: string): boolean {
  if (!time || typeof time !== 'string') return false;
  const regex = /^([01]\d|2[0-3]):([0-5]\d)$/;
  return regex.test(time);
}

/**
 * Sanitizes a string — trims whitespace, returns empty string if null/undefined.
 */
function sanitize(value: unknown): string {
  if (value === null || value === undefined) return '';
  return String(value).trim();
}

/**
 * Validates status is one of the allowed values.
 */
function isValidStatus(status: string): boolean {
  return ['Present', 'Late', 'Absent'].includes(status);
}

/**
 * Calculates attendance status based on detection time vs start time.
 * Returns 'Present', 'Late', or 'Absent'.
 */
function calculateStatus(
  startTime: string,
  detectionTime: string,
  lateThresholdMinutes: number
): 'Present' | 'Late' | 'Absent' {
  if (!isValidTime(startTime) || !isValidTime(detectionTime)) {
    return 'Present'; // fallback — can't calculate without valid times
  }

  const [startHour, startMin] = startTime.split(':').map(Number);
  const [detectHour, detectMin] = detectionTime.split(':').map(Number);

  const startMinutes = startHour * 60 + startMin;
  const detectMinutes = detectHour * 60 + detectMin;
  const diffMinutes = detectMinutes - startMinutes;

  // Student arrived before class started — mark Present
  if (diffMinutes <= 0) return 'Present';

  if (diffMinutes <= lateThresholdMinutes) {
    return 'Present';
  } else if (diffMinutes <= lateThresholdMinutes * 3) {
    return 'Late';
  } else {
    return 'Absent';
  }
}

// ─── GET ──────────────────────────────────────────────────────────────────────

export async function GET(req: NextRequest) {
  try {
    const url = new URL(req.url);
    const roll_no = sanitize(url.searchParams.get('roll_no'));
    const section  = sanitize(url.searchParams.get('section'));
    const date     = sanitize(url.searchParams.get('date'));
    const subject  = sanitize(url.searchParams.get('subject'));

    // ── Get attendance by roll_no ──
    if (roll_no) {
      // Validate roll_no is not suspiciously long (basic injection guard)
      if (roll_no.length > 50) {
        return NextResponse.json(
          { success: false, message: 'Invalid roll_no' },
          { status: 400 }
        );
      }

      // Deduplicate at DB level: for each (roll_no, date, subject) combo,
      // return only the row with the highest id (last update wins).
      // This ensures a student marked twice in the same class is counted once.
      const recs = db.prepare(`
        SELECT a.*
        FROM attendance a
        INNER JOIN (
          SELECT MAX(id) AS max_id
          FROM attendance
          WHERE roll_no = ?
          GROUP BY date, subject
        ) dedup ON a.id = dedup.max_id
        ORDER BY a.date DESC
      `).all(roll_no) as AttendanceRecord[];

      // ── Per-subject summary (attended = Present + Late, Late = full credit) ──
      const summaryMap = new Map<string, { attended: number; total: number; present: number; late: number; absent: number }>();
      recs.forEach((r) => {
        const subj = (r.subject || 'Unknown').trim();
        if (!summaryMap.has(subj)) {
          summaryMap.set(subj, { attended: 0, total: 0, present: 0, late: 0, absent: 0 });
        }
        const s = summaryMap.get(subj)!;
        const status = r.status?.trim().toLowerCase();
        s.total++;
        if (status === 'present') { s.present++; s.attended++; }
        else if (status === 'late') { s.late++; s.attended++; } // Late = full credit
        else if (status === 'absent') { s.absent++; }
      });

      const summary = Array.from(summaryMap.entries()).map(([subject, data]) => ({
        subject,
        ...data,
        attendanceRate: data.total > 0
          ? Math.round((data.attended / data.total) * 1000) / 10
          : 0,
      }));

      return NextResponse.json({ success: true, attendance: recs, summary });
    }

    // ── Get attendance by section + date + subject ──
    if (section || date || subject) {
      // If any of the three are provided, all three are required
      if (!section || !date || !subject) {
        return NextResponse.json(
          {
            success: false,
            message: 'section, date, and subject are all required when filtering by class',
          },
          { status: 400 }
        );
      }

      if (!isValidDate(date)) {
        return NextResponse.json(
          { success: false, message: 'Invalid date format. Use YYYY-MM-DD' },
          { status: 400 }
        );
      }

      // Deduplicate at DB level — only latest record per student per subject for this class
      const recs = db.prepare(`
        SELECT a.*
        FROM attendance a
        INNER JOIN (
          SELECT MAX(id) AS max_id
          FROM attendance
          WHERE section = ? AND date = ? AND subject = ?
          GROUP BY roll_no
        ) dedup ON a.id = dedup.max_id
        ORDER BY a.roll_no ASC
      `).all(section, date, subject) as AttendanceRecord[];

      return NextResponse.json({ success: true, attendance: recs });
    }

    // ── Return all records (admin/debug use) — deduplicated ──
    const all = db.prepare(`
      SELECT a.*
      FROM attendance a
      INNER JOIN (
        SELECT MAX(id) AS max_id
        FROM attendance
        GROUP BY roll_no, date, subject
      ) dedup ON a.id = dedup.max_id
      ORDER BY a.date DESC, a.roll_no ASC
    `).all() as AttendanceRecord[];

    return NextResponse.json({ success: true, attendance: all });
  } catch (err) {
    console.error('attendance GET error', err);
    return NextResponse.json(
      { success: false, message: 'Internal server error' },
      { status: 500 }
    );
  }
}

// ─── POST ─────────────────────────────────────────────────────────────────────

export async function POST(req: NextRequest) {
  try {
    let body: Record<string, unknown>;

    try {
      body = await req.json();
    } catch {
      return NextResponse.json(
        { success: false, message: 'Invalid JSON body' },
        { status: 400 }
      );
    }

    const roll_no               = sanitize(body.roll_no);
    const date                  = sanitize(body.date);
    const status                = sanitize(body.status);
    const section               = sanitize(body.section);
    const subject               = sanitize(body.subject);
    const start_time            = sanitize(body.start_time);
    const detection_time        = sanitize(body.detection_time);
    const late_threshold_raw    = body.late_threshold_minutes;
    const late_threshold_minutes =
      typeof late_threshold_raw === 'number' && late_threshold_raw > 0
        ? Math.floor(late_threshold_raw)
        : 10;

    // ── Required field validation ──
    if (!roll_no) {
      return NextResponse.json(
        { success: false, message: 'roll_no is required' },
        { status: 400 }
      );
    }
    if (!date) {
      return NextResponse.json(
        { success: false, message: 'date is required' },
        { status: 400 }
      );
    }
    if (!isValidDate(date)) {
      return NextResponse.json(
        { success: false, message: 'Invalid date format. Use YYYY-MM-DD' },
        { status: 400 }
      );
    }

    // ── Status validation ──
    const finalStatus = status && isValidStatus(status) ? status : 'Absent';

    // ── Time validation (soft — don't reject, just warn) ──
    const validStartTime     = isValidTime(start_time) ? start_time : '';
    const validDetectionTime = isValidTime(detection_time) ? detection_time : '';

    // ── Check if student exists ──
    const studentExists = db
      .prepare('SELECT roll_no FROM students WHERE roll_no = ?')
      .get(roll_no);

    if (!studentExists) {
      return NextResponse.json(
        { success: false, message: `Student with roll_no '${roll_no}' not found` },
        { status: 404 }
      );
    }

    // ── Check for duplicate record ──
    if (section && subject) {
      const duplicate = db
        .prepare(
          'SELECT id FROM attendance WHERE roll_no = ? AND date = ? AND section = ? AND subject = ?'
        )
        .get(roll_no, date, section, subject);

      if (duplicate) {
        return NextResponse.json(
          {
            success: false,
            message: 'Attendance record already exists. Use PUT to update it.',
          },
          { status: 409 }
        );
      }
    }

    const end_time_post    = sanitize(body.end_time);
    const validEndTime_post = isValidTime(end_time_post) ? end_time_post : '';

    db.prepare(
      `INSERT INTO attendance
        (roll_no, date, status, section, subject, start_time, end_time, detection_time, late_threshold_minutes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      roll_no,
      date,
      finalStatus,
      section,
      subject,
      validStartTime,
      validEndTime_post,
      validDetectionTime,
      late_threshold_minutes
    );

    return NextResponse.json({ success: true, message: 'Attendance recorded' });
  } catch (err) {
    console.error('attendance POST error', err);
    return NextResponse.json(
      { success: false, message: 'Internal server error' },
      { status: 500 }
    );
  }
}

// ─── PUT ──────────────────────────────────────────────────────────────────────

export async function PUT(req: NextRequest) {
  try {
    let payload: Record<string, unknown>;

    try {
      payload = await req.json();
    } catch {
      return NextResponse.json(
        { success: false, message: 'Invalid JSON body' },
        { status: 400 }
      );
    }

    const roll_no        = sanitize(payload.roll_no);
    const date           = sanitize(payload.date);
    const section        = sanitize(payload.section);
    const subject        = sanitize(payload.subject);
    const start_time     = sanitize(payload.start_time);
    const end_time       = sanitize(payload.end_time);
    const detection_time = sanitize(payload.detection_time);
    const statusOverride = sanitize(payload.status);

    // ── Required field validation ──
    if (!roll_no) {
      return NextResponse.json(
        { success: false, message: 'roll_no is required' },
        { status: 400 }
      );
    }
    if (!date) {
      return NextResponse.json(
        { success: false, message: 'date is required' },
        { status: 400 }
      );
    }
    if (!section) {
      return NextResponse.json(
        { success: false, message: 'section is required' },
        { status: 400 }
      );
    }
    if (!subject) {
      return NextResponse.json(
        { success: false, message: 'subject is required' },
        { status: 400 }
      );
    }
    if (!isValidDate(date)) {
      return NextResponse.json(
        { success: false, message: 'Invalid date format. Use YYYY-MM-DD' },
        { status: 400 }
      );
    }

    // ── Validate times if provided ──
    const validStartTime     = isValidTime(start_time) ? start_time : '';
    const validEndTime       = isValidTime(end_time) ? end_time : '';
    const validDetectionTime = isValidTime(detection_time) ? detection_time : '';

    // ── Determine final status ──
    let finalStatus: string;

    if (statusOverride && isValidStatus(statusOverride)) {
      // Explicit status override — trust it
      finalStatus = statusOverride;
    } else if (validStartTime && validDetectionTime) {
      // Auto-calculate from times
      const lateThreshold =
        typeof payload.late_threshold_minutes === 'number' &&
        payload.late_threshold_minutes > 0
          ? Math.floor(payload.late_threshold_minutes)
          : 10;
      finalStatus = calculateStatus(validStartTime, validDetectionTime, lateThreshold);
    } else {
      // No times, no override — default to Present (face was detected)
      finalStatus = 'Present';
    }

    const lateThreshold =
      typeof payload.late_threshold_minutes === 'number' && payload.late_threshold_minutes > 0
        ? Math.floor(payload.late_threshold_minutes)
        : 10;

    // ── Check if student exists ──
    const studentExists = db
      .prepare('SELECT roll_no FROM students WHERE roll_no = ?')
      .get(roll_no);

    if (!studentExists) {
      return NextResponse.json(
        { success: false, message: `Student with roll_no '${roll_no}' not found` },
        { status: 404 }
      );
    }

    // ── Upsert ──
    const existing = db
      .prepare(
        'SELECT id FROM attendance WHERE roll_no = ? AND date = ? AND section = ? AND subject = ?'
      )
      .get(roll_no, date, section, subject) as { id: number } | undefined;

    if (existing?.id) {
      db.prepare(
        `UPDATE attendance
           SET status = ?, start_time = ?, end_time = ?, detection_time = ?, late_threshold_minutes = ?
         WHERE id = ?`
      ).run(finalStatus, validStartTime, validEndTime, validDetectionTime, lateThreshold, existing.id);
    } else {
      db.prepare(
        `INSERT INTO attendance
          (roll_no, date, status, section, subject, start_time, end_time, detection_time, late_threshold_minutes)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        roll_no,
        date,
        finalStatus,
        section,
        subject,
        validStartTime,
        validEndTime,
        validDetectionTime,
        lateThreshold
      );
    }

    return NextResponse.json({
      success: true,
      status: finalStatus,
      message: `Marked as ${finalStatus}`,
    });
  } catch (err) {
    console.error('attendance PUT error', err);
    return NextResponse.json(
      { success: false, message: 'Internal server error' },
      { status: 500 }
    );
  }
}