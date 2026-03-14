import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

export const runtime = 'nodejs'; // ensure we have fs

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get('photo') as File | null;
    const roll = formData.get('roll_no')?.toString() || '';
    const name = formData.get('student_name')?.toString() || '';

    if (!file) {
      return NextResponse.json({ success: false, message: 'No file provided' }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const ext = file.name?.split('.').pop()?.toLowerCase() || '';
    const safeName = `${roll.replace(/[^a-zA-Z0-9]/g, '')}_${name
      .replace(/[^a-zA-Z0-9]/g, '_')}.${ext}`;

    // Save to students folder (for display)
    const studentsDir = path.join(process.cwd(), 'public', 'students');
    fs.mkdirSync(studentsDir, { recursive: true });
    const studentsFilepath = path.join(studentsDir, safeName);
    await fs.promises.writeFile(studentsFilepath, buffer);
    const url = `/students/${safeName}`;

    // Also save to student_training folder (for face detection)
    const trainingDir = path.join(process.cwd(), 'public', 'student_training');
    fs.mkdirSync(trainingDir, { recursive: true });
    const trainingFilepath = path.join(trainingDir, safeName);
    await fs.promises.writeFile(trainingFilepath, buffer);

    return NextResponse.json({ 
      success: true, 
      filename: safeName, 
      path: studentsFilepath, 
      trainingPath: trainingFilepath,
      url 
    });
  } catch (err) {
    console.error('upload-photo error', err);
    return NextResponse.json({ success: false, message: 'Upload failed' }, { status: 500 });
  }
}
