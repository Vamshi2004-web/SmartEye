'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import '../../pages.css';

interface SectionSubjectPair {
  section: string;
  subject: string;
}

interface FacultyAttendanceProps {
  user: any;
}

interface ClassSession {
  id: number;
  day: string;
  subject: string;
  section: string;
  startTime: string;
  endTime: string;
  room: string;
}

interface Student {
  roll_no: string;
  full_name: string;
  email: string;
  status?: string;
}

// Time source: timetable auto-filled OR manually typed
type TimeSource = 'timetable' | 'manual';

export default function FacultyAttendance({ user }: FacultyAttendanceProps) {
  const [section, setSection]               = useState('');
  const [subject, setSubject]               = useState('');
  const [facultySubjects, setFacultySubjects] = useState<SectionSubjectPair[]>([]);
  const [sections, setSections]             = useState<string[]>([]);

  // All today's classes for the selected section
  const [todayClasses, setTodayClasses]     = useState<ClassSession[]>([]);
  // The class selected from timetable dropdown (null = none selected / manual mode)
  const [selectedClass, setSelectedClass]   = useState<ClassSession | null>(null);
  // Currently running class (auto-detected from current time)
  const [currentClass, setCurrentClass]     = useState<ClassSession | null>(null);

  // Manual time overrides — empty string means "use timetable value"
  const [manualStartTime, setManualStartTime] = useState('');
  const [manualEndTime, setManualEndTime]     = useState('');
  const [timeSource, setTimeSource]           = useState<TimeSource>('timetable');

  const [students, setStudents]             = useState<Student[]>([]);
  const [detectedStudents, setDetectedStudents] = useState<string[]>([]);
  const [isDetecting, setIsDetecting]       = useState(false);
  const [message, setMessage]               = useState<string | null>(null);
  const [messageType, setMessageType]       = useState<'info' | 'success' | 'error'>('info');
  const [attendanceData, setAttendanceData] = useState<any[]>([]);
  const [lateThreshold, setLateThreshold]   = useState(10);

  const pollRef     = useRef<NodeJS.Timeout | null>(null);
  const endTimerRef = useRef<NodeJS.Timeout | null>(null);

  // ── Resolved times: manual overrides timetable ───────────────────────────────
  const resolvedStartTime = timeSource === 'manual'
    ? manualStartTime
    : (selectedClass?.startTime || manualStartTime);

  const resolvedEndTime = timeSource === 'manual'
    ? manualEndTime
    : (selectedClass?.endTime || manualEndTime);

  // ── Helpers ──────────────────────────────────────────────────────────────────
  const showMessage = (text: string, type: 'info' | 'success' | 'error' = 'info') => {
    setMessage(text);
    setMessageType(type);
  };

  const getCurrentDay = () => {
    const days = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    return days[new Date().getDay()];
  };

  const toMinutes = (time: string): number => {
    if (!time) return 0;
    const [h, m] = time.split(':').map(Number);
    return h * 60 + m;
  };

  const msUntil = (time: string): number => {
    const now           = new Date();
    const nowMinutes    = now.getHours() * 60 + now.getMinutes();
    const nowSeconds    = now.getSeconds();
    const targetMinutes = toMinutes(time);
    return (targetMinutes - nowMinutes) * 60 * 1000 - nowSeconds * 1000;
  };

  // ── Fetch faculty subjects ────────────────────────────────────────────────────
  useEffect(() => {
    const fetchFacultySubjects = async () => {
      try {
        const res  = await fetch(`/api/user?email=${user?.email}`);
        const data = await res.json();
        if (data.success && data.user?.facultySubjects) {
          setFacultySubjects(data.user.facultySubjects);
          const uniqueSections = [
            ...new Set(data.user.facultySubjects.map((s: any) => s.section)),
          ] as string[];
          setSections(uniqueSections);
          if (uniqueSections.length > 0 && !uniqueSections.includes(section)) {
            setSection(uniqueSections[0]);
          }
        }
      } catch (err) {
        console.error('Error fetching faculty subjects:', err);
      }
    };
    if (user?.email) fetchFacultySubjects();
  }, [user?.email]);

  // ── Sync subject when section changes ────────────────────────────────────────
  useEffect(() => {
    if (section && facultySubjects.length > 0) {
      const subs = facultySubjects.filter((f) => f.section === section).map((f) => f.subject);
      if (subs.length > 0 && !subs.includes(subject)) setSubject(subs[0]);
      else if (subs.length === 0) setSubject('');
    }
  }, [section, facultySubjects]);

  // ── Fetch today's timetable for selected section ──────────────────────────────
  useEffect(() => {
    const fetchTimetable = async () => {
      if (!section) return;
      try {
        const day  = getCurrentDay();
        const res  = await fetch(`/api/timetable?section=${section}&day=${day}`);
        const data = await res.json();

        if (data.success && data.timetable?.length > 0) {
          setTodayClasses(data.timetable);

          // Auto-detect currently running class
          const now         = new Date();
          const currentMins = now.getHours() * 60 + now.getMinutes();
          let running: ClassSession | null = null;

          for (const cls of data.timetable) {
            const start = toMinutes(cls.startTime);
            const end   = toMinutes(cls.endTime);
            if (currentMins >= start && currentMins <= end) {
              running = cls;
              break;
            }
          }

          if (running) {
            // A class is running right now — auto-select it
            setCurrentClass(running);
            setSelectedClass(running);
            setSubject(running.subject);
            setTimeSource('timetable');
          } else {
            setCurrentClass(null);
            // Pick the next upcoming class for today as default
            const upcoming = data.timetable.find(
              (cls: ClassSession) => toMinutes(cls.startTime) > currentMins
            );
            if (upcoming) {
              setSelectedClass(upcoming);
              setTimeSource('timetable');
            } else {
              // All classes done for today — leave selectedClass null, prompt manual
              setSelectedClass(null);
            }
          }
        } else {
          // No timetable for today — switch to manual mode
          setTodayClasses([]);
          setSelectedClass(null);
          setCurrentClass(null);
          setTimeSource('manual');
        }
      } catch (err) {
        console.error('Error fetching timetable:', err);
        setTimeSource('manual');
      }
    };
    fetchTimetable();
  }, [section]);

  // ── Fetch students for selected section ───────────────────────────────────────
  useEffect(() => {
    const fetchStudents = async () => {
      if (!section || !subject) return;
      try {
        const res  = await fetch(`/api/register-student?section=${section}`);
        const data = await res.json();
        if (data.success && data.students) setStudents(data.students);
      } catch (err) {
        console.error('Error fetching students:', err);
      }
    };
    fetchStudents();
  }, [section, subject]);

  // ── Refresh attendance table ──────────────────────────────────────────────────
  const refreshAttendance = useCallback(async () => {
    if (!section || !subject) return;
    try {
      const today = new Date().toISOString().split('T')[0];
      const res   = await fetch(`/api/attendance?section=${section}&date=${today}&subject=${subject}`);
      const data  = await res.json();
      if (data.success) setAttendanceData(data.attendance || []);
    } catch (err) {
      console.error('Error refreshing attendance:', err);
    }
  }, [section, subject]);

  // ── Auto-mark remaining students as absent ────────────────────────────────────
  const markRemainingAbsent = useCallback(async () => {
    if (!section || !subject || !resolvedStartTime) return;
    
    try {
      const today = new Date().toISOString().split('T')[0];
      
      // Step 1: Get all students in the section
      const studentsRes = await fetch(`/api/register-student?section=${section}`);
      const studentsData = await studentsRes.json();
      const allStudents = studentsData.students || [];
      
      if (allStudents.length === 0) return;
      
      // Step 2: Get today's attendance records for this subject
      const attendanceRes = await fetch(
        `/api/attendance?section=${section}&date=${today}&subject=${subject}`
      );
      const attendanceData = await attendanceRes.json();
      const markedRollNos = new Set(
        (attendanceData.attendance || []).map((a: any) => a.roll_no)
      );
      
      // Step 3: Find students NOT yet marked
      const unmarkedStudents = allStudents.filter(
        (student: Student) => !markedRollNos.has(student.roll_no)
      );
      
      // Step 4: Mark each unmarked student as Absent
      if (unmarkedStudents.length === 0) {
        showMessage('All students already marked.', 'info');
        return;
      }
      
      let successCount = 0;
      for (const student of unmarkedStudents) {
        const res = await fetch('/api/attendance', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            roll_no: student.roll_no,
            student_email: student.email,
            section: section,
            subject: subject,
            date: today,
            status: 'Absent',
            start_time: resolvedStartTime,
            end_time: resolvedEndTime || '',
            detection_time: null,  // Not detected by camera
            late_threshold_minutes: lateThreshold
          }),
        });
        
        if (res.ok) successCount++;
      }
      
      showMessage(
        `✓ Automatically marked ${successCount} remaining student(s) as Absent`,
        'success'
      );
      
    } catch (err) {
      console.error('Error marking remaining absent:', err);
      showMessage('Error auto-marking absent students', 'error');
    }
  }, [section, subject, resolvedStartTime, resolvedEndTime, lateThreshold]);

  // ── Cleanup on unmount ────────────────────────────────────────────────────────
  useEffect(() => () => {
    if (pollRef.current)     clearInterval(pollRef.current);
    if (endTimerRef.current) clearTimeout(endTimerRef.current);
  }, []);

  // ── Stop detection ────────────────────────────────────────────────────────────
  const stopDetection = useCallback(async (reason: 'manual' | 'auto' | 'finished') => {
    if (pollRef.current)     clearInterval(pollRef.current);
    if (endTimerRef.current) clearTimeout(endTimerRef.current);
    pollRef.current     = null;
    endTimerRef.current = null;

    if (reason !== 'finished') {
      try { await fetch('/api/run-face-detection', { method: 'DELETE' }); } catch { /* ignore */ }
    }

    setIsDetecting(false);
    
    // ✨ NEW: Auto-mark remaining students as absent
    await markRemainingAbsent();
    
    // Then refresh attendance table
    await refreshAttendance();

    const msgs = {
      manual:   'Detection stopped manually.',
      auto:     '⏰ Class ended — detection stopped automatically.',
      finished: 'Detection finished — all students processed.',
    };
    showMessage(msgs[reason], reason === 'auto' ? 'info' : 'success');
  }, [refreshAttendance, markRemainingAbsent]);

  // ── Poll Flask ────────────────────────────────────────────────────────────────
  const startPolling = useCallback(() => {
    pollRef.current = setInterval(async () => {
      try {
        const res  = await fetch('/api/run-face-detection');
        const data = await res.json();

        if (data.detected?.length > 0) {
          setDetectedStudents((prev) => [
            ...new Set([...prev, ...data.detected.map((d: any) => d.roll_no)]),
          ]);
        }

        if (!data.running) {
          clearInterval(pollRef.current!);
          pollRef.current = null;
          await stopDetection('finished');
        }
      } catch {
        clearInterval(pollRef.current!);
        pollRef.current = null;
        setIsDetecting(false);
        await refreshAttendance();
      }
    }, 2000);
  }, [stopDetection, refreshAttendance]);

  // ── Schedule auto-stop at end time ────────────────────────────────────────────
  const scheduleAutoStop = useCallback((endTime: string) => {
    if (endTimerRef.current) clearTimeout(endTimerRef.current);
    const ms = msUntil(endTime);
    if (ms <= 0) { stopDetection('auto'); return; }
    showMessage(
      `Detection running. Auto-stops at ${endTime} (in ${Math.round(ms / 60000)} min).`,
      'info'
    );
    endTimerRef.current = setTimeout(() => stopDetection('auto'), ms);
  }, [stopDetection]);

  // ── Start detection ───────────────────────────────────────────────────────────
  const handleStartDetection = async () => {
    if (!section || !subject) {
      showMessage('Please select a section and subject first.', 'error');
      return;
    }
    if (!resolvedStartTime) {
      showMessage('Start time is required. Select a class or enter it manually.', 'error');
      return;
    }
    if (!resolvedEndTime) {
      showMessage('End time is required. Select a class or enter it manually.', 'error');
      return;
    }
    if (msUntil(resolvedEndTime) <= 0) {
      showMessage(`End time ${resolvedEndTime} has already passed. Please update it.`, 'error');
      return;
    }

    const today = new Date().toISOString().split('T')[0];
    setIsDetecting(true);
    setDetectedStudents([]);
    showMessage(
      `Starting face detection for ${subject} (${section}) — ${resolvedStartTime} to ${resolvedEndTime}`,
      'info'
    );

    try {
      const res = await fetch('/api/run-face-detection', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          section,
          subject,
          date:          today,
          startTime:     resolvedStartTime,
          endTime:       resolvedEndTime,
          lateThreshold,
        }),
      });
      const result = await res.json();
      if (!result.success) {
        showMessage(result.message || 'Could not start detection.', 'error');
        setIsDetecting(false);
        return;
      }
      startPolling();
      scheduleAutoStop(resolvedEndTime);
    } catch (err: any) {
      showMessage('Error: ' + err.message, 'error');
      setIsDetecting(false);
    }
  };

  // ── Manual mark ──────────────────────────────────────────────────────────────
  const handleMarkAttendance = async (student: Student, status: string) => {
    const today         = new Date().toISOString().split('T')[0];
    const detectionTime = new Date().toTimeString().slice(0, 5);

    try {
      const res = await fetch('/api/attendance', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          roll_no:        student.roll_no,
          section,
          subject,
          date:           today,
          start_time:     resolvedStartTime || '00:00',
          end_time:       resolvedEndTime   || '',
          detection_time: detectionTime,
          status,
        }),
      });
      const data = await res.json();
      if (data.success) {
        showMessage(`Marked ${student.full_name} as ${data.status}`, 'success');
        setAttendanceData((prev) => {
          const existing = prev.find((a) => a.roll_no === student.roll_no);
          if (existing) return prev.map((a) => a.roll_no === student.roll_no ? { ...a, status: data.status } : a);
          return [...prev, { roll_no: student.roll_no, status: data.status }];
        });
      }
    } catch {
      showMessage('Error marking attendance', 'error');
    }
  };

  const handleMarkAllAbsent = async () => {
    for (const student of students) await handleMarkAttendance(student, 'Absent');
    showMessage('All students marked as Absent', 'info');
  };

  const getAttendanceRecord = (roll_no: string) => attendanceData.find((a) => a.roll_no === roll_no);
  const getStudentStatus    = (roll_no: string) => getAttendanceRecord(roll_no)?.status || 'Not Marked';

  // ── Render ────────────────────────────────────────────────────────────────────
  return (
    <div className="page-container">
      <h1 className="page-title">Attendance Management</h1>

      <div className="card">
        <h3>Automated Face Detection Attendance</h3>
      
        <div className="form-container">

          {/* Section */}
          <div className="form-group">
            <label>Section</label>
            <select
              value={section}
              onChange={(e) => setSection(e.target.value)}
              disabled={sections.length === 0}
            >
              <option value="">{sections.length === 0 ? 'No sections assigned' : 'Select Section'}</option>
              {sections.map((sec) => <option key={sec} value={sec}>Section {sec}</option>)}
            </select>
          </div>

          {/* Subject */}
          <div className="form-group">
            <label>Subject</label>
            <select
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              disabled={!section || facultySubjects.filter((f) => f.section === section).length === 0}
            >
              <option value="">{!section ? 'Choose section first' : 'Select Subject'}</option>
              {facultySubjects.filter((f) => f.section === section).map((f, idx) => (
                <option key={idx} value={f.subject}>{f.subject}</option>
              ))}
            </select>
          </div>

          {/* ── Time source toggle ── */}
          <div className="form-group">
            <label>Time Source</label>
            <div style={{ display: 'flex', gap: 10, marginTop: 6 }}>
              <button
                type="button"
                onClick={() => setTimeSource('timetable')}
                style={{
                  padding: '8px 16px',
                  borderRadius: 8,
                  border: '2px solid',
                  borderColor: timeSource === 'timetable' ? '#4f46e5' : '#ddd',
                  background: timeSource === 'timetable' ? 'rgba(79,70,229,0.08)' : '#f8f9fa',
                  color: timeSource === 'timetable' ? '#4f46e5' : '#666',
                  fontWeight: 600,
                  cursor: 'pointer',
                  fontSize: 13,
                }}
              >
                📅 From Timetable
              </button>
              <button
                type="button"
                onClick={() => setTimeSource('manual')}
                style={{
                  padding: '8px 16px',
                  borderRadius: 8,
                  border: '2px solid',
                  borderColor: timeSource === 'manual' ? '#4f46e5' : '#ddd',
                  background: timeSource === 'manual' ? 'rgba(79,70,229,0.08)' : '#f8f9fa',
                  color: timeSource === 'manual' ? '#4f46e5' : '#666',
                  fontWeight: 600,
                  cursor: 'pointer',
                  fontSize: 13,
                }}
              >
                ✏️ Enter Manually
              </button>
            </div>
          </div>

          {/* ── Timetable class picker ── */}
          {timeSource === 'timetable' && (
            <div className="form-group">
              <label>Select Class from Today's Timetable</label>
              {todayClasses.length === 0 ? (
                <div style={{
                  padding: '12px 14px',
                  background: 'rgba(245,158,11,0.08)',
                  border: '1px solid rgba(245,158,11,0.3)',
                  borderRadius: 8,
                  fontSize: 13,
                  color: '#92400e',
                }}>
                  ⚠️ No classes found in timetable for today ({getCurrentDay()}).
                  Switch to manual entry or add classes to the timetable.
                </div>
              ) : (
                <>
                  <select
                    value={selectedClass?.id ?? ''}
                    onChange={(e) => {
                      const cls = todayClasses.find((c) => c.id === Number(e.target.value));
                      setSelectedClass(cls || null);
                      if (cls) setSubject(cls.subject);
                    }}
                  >
                    <option value="">Select a class…</option>
                    {todayClasses.map((cls) => {
                      const now         = new Date();
                      const currentMins = now.getHours() * 60 + now.getMinutes();
                      const isRunning   =
                        currentMins >= toMinutes(cls.startTime) &&
                        currentMins <= toMinutes(cls.endTime);
                      const isPast      = toMinutes(cls.endTime) < currentMins;
                      const label = `${cls.subject} — ${cls.startTime} to ${cls.endTime}${cls.room ? ` (${cls.room})` : ''}${isRunning ? ' 🟢 Running now' : isPast ? ' ✓ Done' : ''}`;
                      return <option key={cls.id} value={cls.id}>{label}</option>;
                    })}
                  </select>

                  {/* Show resolved times as read-only info */}
                  {selectedClass && (
                    <div style={{
                      marginTop: 10,
                      padding: '10px 14px',
                      background: currentClass?.id === selectedClass.id
                        ? 'rgba(16,185,129,0.08)'
                        : 'rgba(79,70,229,0.06)',
                      border: `1px solid ${currentClass?.id === selectedClass.id ? 'rgba(16,185,129,0.3)' : 'rgba(79,70,229,0.2)'}`,
                      borderRadius: 8,
                      fontSize: 13,
                    }}>
                      {currentClass?.id === selectedClass.id && (
                        <div style={{ fontWeight: 700, color: '#10b981', marginBottom: 6 }}>
                          🟢 Class is running now
                        </div>
                      )}
                      <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap' }}>
                        <span><strong>Subject:</strong> {selectedClass.subject}</span>
                        <span><strong>Start:</strong> {selectedClass.startTime}</span>
                        <span><strong>End:</strong> {selectedClass.endTime}</span>
                        {selectedClass.room && <span><strong>Room:</strong> {selectedClass.room}</span>}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {/* ── Manual time entry ── */}
          {timeSource === 'manual' && (
            <>
              <div className="form-group">
                <label>Start Time</label>
                <input
                  type="time"
                  value={manualStartTime}
                  onChange={(e) => setManualStartTime(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label>End Time</label>
                <input
                  type="time"
                  value={manualEndTime}
                  onChange={(e) => setManualEndTime(e.target.value)}
                />
                {manualEndTime && msUntil(manualEndTime) <= 0 && !isDetecting && (
                  <p style={{ color: '#ef4444', fontSize: 13, marginTop: 4 }}>
                    ⚠️ End time {manualEndTime} has already passed.
                  </p>
                )}
              </div>
            </>
          )}

          {/* Late threshold */}
          <div className="form-group">
            <label>Late Threshold (minutes)</label>
            <input
              type="number"
              value={lateThreshold}
              onChange={(e) => setLateThreshold(Number(e.target.value))}
              min={1}
              max={60}
            />
          </div>

          {/* Resolved time summary */}
          {(resolvedStartTime || resolvedEndTime) && (
            <div style={{
              padding: '10px 14px',
              background: '#f8f9fa',
              borderRadius: 8,
              fontSize: 13,
              color: '#333',
              border: '1px solid #e9ecef',
            }}>
              <strong>Will use:</strong>&nbsp;
              Start <code>{resolvedStartTime || '—'}</code> &nbsp;→&nbsp;
              End <code>{resolvedEndTime || '—'}</code>
              &nbsp;·&nbsp;
              <span style={{ color: '#666' }}>
                {timeSource === 'timetable' ? '📅 from timetable' : '✏️ manual entry'}
              </span>
            </div>
          )}

          {/* Buttons */}
          <div className="button-group">
            <button
              className="submit-btn"
              onClick={handleStartDetection}
              disabled={isDetecting || !section || !subject}
            >
              {isDetecting ? '⏳ Detecting…' : '▶ Start Automated Attendance'}
            </button>

            {isDetecting && (
              <button
                className="submit-btn"
                onClick={() => stopDetection('manual')}
                style={{ backgroundColor: '#dc2626' }}
              >
                ■ Stop Detection
              </button>
            )}

            <button
              className="submit-btn"
              onClick={handleMarkAllAbsent}
              disabled={!section || !subject || students.length === 0}
              style={{ backgroundColor: '#6b7280' }}
            >
              Mark All Absent
            </button>
          </div>

          {/* Detection running indicator */}
          {isDetecting && (
            <div className="detection-status-box">
              <span className="pulse-dot" />
              <span>
                Face detection running in PyCharm.
                {detectedStudents.length > 0 && ` Detected: ${detectedStudents.length} student(s).`}
                {resolvedEndTime && ` Auto-stops at ${resolvedEndTime}.`}
              </span>
            </div>
          )}

          {message && <p className={`status-message ${messageType}`}>{message}</p>}
        </div>
      </div>

      {/* Attendance table */}
      {students.length > 0 && (
        <div className="card" style={{ marginTop: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3>Student Attendance — {section} / {subject}</h3>
            <button
              className="submit-btn"
              onClick={refreshAttendance}
              style={{ width: 'auto', padding: '6px 14px' }}
            >
              ↻ Refresh
            </button>
          </div>
          <p>Total: {students.length} | Marked: {attendanceData.length}</p>

          <table className="attendance-table">
            <thead>
              <tr>
                <th>Roll No</th>
                <th>Name</th>
                <th>Status</th>
                <th>Start Time</th>
                <th>End Time</th>
                <th>Detection Time</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {students.map((student) => {
                const status = getStudentStatus(student.roll_no);
                const record = getAttendanceRecord(student.roll_no);
                const statusClass =
                  status === 'Present' ? 'status-present' :
                  status === 'Late'    ? 'status-late'    :
                  status === 'Absent'  ? 'status-absent'  : 'status-pending';

                return (
                  <tr
                    key={student.roll_no}
                    className={detectedStudents.includes(student.roll_no) ? 'just-detected' : ''}
                  >
                    <td>{student.roll_no}</td>
                    <td>{student.full_name}</td>
                    <td><span className={`status-badge ${statusClass}`}>{status}</span></td>
                    <td>{record?.start_time     || '–'}</td>
                    <td>{record?.end_time       || '–'}</td>
                    <td>{record?.detection_time || '–'}</td>
                    <td>
                      <button className="action-btn present" onClick={() => handleMarkAttendance(student, 'Present')}>Present</button>
                      <button className="action-btn late"    onClick={() => handleMarkAttendance(student, 'Late')}>Late</button>
                      <button className="action-btn absent"  onClick={() => handleMarkAttendance(student, 'Absent')}>Absent</button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <style jsx>{`
        .button-group { display:flex; gap:10px; margin:15px 0; flex-wrap:wrap; }
        .attendance-table { width:100%; border-collapse:collapse; margin-top:15px; }
        .attendance-table th, .attendance-table td { padding:10px; text-align:left; border-bottom:1px solid #e5e7eb; }
        .attendance-table th { background:#f9fafb; font-weight:600; }
        .status-badge { padding:4px 8px; border-radius:4px; font-size:12px; font-weight:500; }
        .status-present { background:#dcfce7; color:#166534; }
        .status-late    { background:#fef3c7; color:#92400e; }
        .status-absent  { background:#fee2e2; color:#991b1b; }
        .status-pending { background:#f3f4f6; color:#6b7280; }
        .action-btn { padding:4px 8px; margin:0 2px; border:none; border-radius:4px; cursor:pointer; font-size:12px; }
        .action-btn.present { background:#dcfce7; color:#166534; }
        .action-btn.late    { background:#fef3c7; color:#92400e; }
        .action-btn.absent  { background:#fee2e2; color:#991b1b; }
        .just-detected { background:#f0fdf4; }
        .detection-status-box {
          display:flex; align-items:center; gap:10px;
          background:#eff6ff; border:1px solid #93c5fd;
          border-radius:8px; padding:12px 16px; margin:12px 0;
          font-size:14px; color:#1e40af;
        }
        .pulse-dot {
          width:10px; height:10px; border-radius:50%;
          background:#3b82f6; flex-shrink:0;
          animation: pulse 1.2s infinite;
        }
        @keyframes pulse {
          0%,100% { opacity:1; transform:scale(1); }
          50%      { opacity:.4; transform:scale(1.4); }
        }
        .status-message { padding:10px 14px; border-radius:6px; margin-top:12px; font-size:14px; }
        .status-message.info    { background:#eff6ff; color:#1e40af; border:1px solid #93c5fd; }
        .status-message.success { background:#f0fdf4; color:#166534; border:1px solid #86efac; }
        .status-message.error   { background:#fef2f2; color:#991b1b; border:1px solid #fca5a5; }
      `}</style>
    </div>
  );
}