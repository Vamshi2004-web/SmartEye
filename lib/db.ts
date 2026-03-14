import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';

// ensure a folder to hold the database exists
const dbFolder = path.join(process.cwd(), 'data');
fs.mkdirSync(dbFolder, { recursive: true });

const dbPath = path.join(dbFolder, 'attendance.db');
const db = new Database(dbPath);

// create tables if they don't exist (preserve existing data)
// users holds authentication data for both students and faculty
db.prepare(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    name TEXT,
    role TEXT NOT NULL CHECK (role IN ('student','faculty'))
  )
`).run();

// student-specific information
db.prepare(`
  CREATE TABLE IF NOT EXISTS students (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    roll_no TEXT UNIQUE NOT NULL,
    full_name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    section TEXT,
    branch TEXT,
    phone TEXT,
    address TEXT
  )
`).run();

// faculty-specific information
db.prepare(`
  CREATE TABLE IF NOT EXISTS faculties (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    faculty_id TEXT UNIQUE NOT NULL,
    full_name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    department TEXT,
    specialization TEXT,
    section_assigned TEXT,
    subject TEXT,
    phone TEXT,
    address TEXT
  )
`).run();

// announcements (shared between students and faculty)
db.prepare(`
  CREATE TABLE IF NOT EXISTS announcements (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    description TEXT,
    category TEXT,
    faculty TEXT,
    date TEXT NOT NULL
  )
`).run();

// timetable entries created by faculty
db.prepare(`
  CREATE TABLE IF NOT EXISTS timetable (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    day TEXT,
    subject TEXT,
    section TEXT,
    startTime TEXT,
    endTime TEXT,
    room TEXT
  )
`).run();

// attendance records for students (with roll_no, section, subject for face detection)
db.prepare(`
  CREATE TABLE IF NOT EXISTS attendance (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    roll_no TEXT,
    date TEXT,
    status TEXT,
    section TEXT,
    subject TEXT,
    start_time TEXT,
    detection_time TEXT,
    late_threshold_minutes INTEGER DEFAULT 10,
    FOREIGN KEY (roll_no) REFERENCES students(roll_no)
  )
`).run();

// Drop student_email column if it exists (for migration)
try {
  db.prepare('ALTER TABLE attendance DROP COLUMN student_email').run();
} catch (e) { /* column may not exist or already dropped */ }

// Add office column if it doesn't exist (for existing databases)
try {
  db.prepare('ALTER TABLE faculties ADD COLUMN office TEXT').run();
} catch (e) { /* column may already exist */ }

// Add phone and address columns if they don't exist (for existing databases)
try {
  db.prepare('ALTER TABLE students ADD COLUMN phone TEXT').run();
} catch (e) { /* column may already exist */ }
try {
  db.prepare('ALTER TABLE students ADD COLUMN address TEXT').run();
} catch (e) { /* column may already exist */ }
try {
  db.prepare('ALTER TABLE faculties ADD COLUMN phone TEXT').run();
} catch (e) { /* column may already exist */ }
try {
  db.prepare('ALTER TABLE faculties ADD COLUMN address TEXT').run();
} catch (e) { /* column may already exist */ }

// Add sectionsubject column for storing JSON array of section-subject pairs
try {
  db.prepare('ALTER TABLE faculties ADD COLUMN sectionsubject TEXT').run();
} catch (e) { /* column may already exist */ }

// Faculty section-subject assignments (allows multiple section-subject pairs)
db.prepare(`
  CREATE TABLE IF NOT EXISTS faculty_subjects (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    faculty_email TEXT NOT NULL,
    section TEXT NOT NULL,
    subject TEXT NOT NULL,
    UNIQUE(faculty_email, section, subject)
  )
`).run();

// Add new columns to attendance table if they don't exist (for existing databases)
try {
  db.prepare('ALTER TABLE attendance ADD COLUMN roll_no TEXT').run();
} catch (e) { /* column may already exist */ }
try {
  db.prepare('ALTER TABLE attendance ADD COLUMN section TEXT').run();
} catch (e) { /* column may already exist */ }
try {
  db.prepare('ALTER TABLE attendance ADD COLUMN subject TEXT').run();
} catch (e) { /* column may already exist */ }
try {
  db.prepare('ALTER TABLE attendance ADD COLUMN start_time TEXT').run();
} catch (e) { /* column may already exist */ }
try {
  db.prepare('ALTER TABLE attendance ADD COLUMN late_threshold_minutes INTEGER DEFAULT 10').run();
} catch (e) { /* column may already exist */ }
try {
  db.prepare('ALTER TABLE attendance ADD COLUMN detection_time TEXT').run();
} catch (e) { /* column may already exist */ }
try {
  db.prepare('ALTER TABLE attendance ADD COLUMN end_time TEXT DEFAULT ""').run();
} catch (e) { /* column may already exist */ }



export default db;
