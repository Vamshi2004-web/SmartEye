// app/api/run-face-detection/route.ts
// Place this file at:  src/app/api/run-face-detection/route.ts
//
// This route bridges the Next.js frontend (VSCode) and the
// Flask face-detection server (PyCharm) running on port 5001.

import { NextRequest, NextResponse } from 'next/server';

const FLASK_URL = 'http://localhost:5001';

// POST  — start detection
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    // Validate required fields sent by FacultyAttendance component
    const { section, subject, date, startTime, endTime, lateThreshold } = body;
    if (!section || !subject || !date || !startTime || !endTime) {
      return NextResponse.json(
        { success: false, message: 'Missing required session fields' },
        { status: 400 }
      );
    }

    // Forward to Flask
    const flaskRes = await fetch(`${FLASK_URL}/start-detection`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ section, subject, date, startTime, endTime, lateThreshold }),
    });

    if (!flaskRes.ok) {
      const err = await flaskRes.json().catch(() => ({}));
      return NextResponse.json(
        { success: false, message: err.message || 'Flask server error' },
        { status: flaskRes.status }
      );
    }

    const data = await flaskRes.json();
    return NextResponse.json(data);

  } catch (error: any) {
    // Flask not running
    if (error.cause?.code === 'ECONNREFUSED') {
      return NextResponse.json(
        {
          success: false,
          message:
            'Face detection server is not running. Please start face_detection_server.py in PyCharm first.',
        },
        { status: 503 }
      );
    }
    return NextResponse.json(
      { success: false, message: error.message },
      { status: 500 }
    );
  }
}

// GET  — poll detection status + get results when done
export async function GET() {
  try {
    const flaskRes = await fetch(`${FLASK_URL}/detection-status`);
    const data     = await flaskRes.json();

    // Map Flask response to what FacultyAttendance expects:
    // { success, detected: [{roll_no, name, status, detection_time}] }
    return NextResponse.json({
      success:  true,
      running:  data.running,
      detected: data.detected ?? [],
    });

  } catch (error: any) {
    if (error.cause?.code === 'ECONNREFUSED') {
      return NextResponse.json({ success: false, running: false, detected: [] });
    }
    return NextResponse.json({ success: false, running: false, detected: [] });
  }
}

// DELETE  — stop detection early
export async function DELETE() {
  try {
    await fetch(`${FLASK_URL}/stop-detection`, { method: 'POST' });
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ success: false });
  }
}