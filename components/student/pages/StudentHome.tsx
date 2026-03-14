'use client';

import { useState, useEffect } from 'react';
import '../../pages.css';

interface StudentHomeProps {
  user: any;
}

interface TimetableEntry {
  id: number;
  day: string;
  subject: string;
  section: string;
  startTime: string;
  endTime: string;
  room: string;
}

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
}

export default function StudentHome({ user }: StudentHomeProps) {
  const [currentTime, setCurrentTime] = useState('');
  const [currentDate, setCurrentDate] = useState('');
  const [rollNumber, setRollNumber] = useState('Loading...');
  const [section, setSection] = useState('');
  const [timetable, setTimetable] = useState<TimetableEntry[]>([]);
  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const getTodayDate = () => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  // FIX: lowercase day names to match DB values ("monday", "thursday" etc.)
  const getTodayDay = () => {
    const days = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    return days[new Date().getDay()];
  };

  const todayDate = getTodayDate();
  const todayDay = getTodayDay();

  useEffect(() => {
    const updateDateTime = () => {
      const now = new Date();
      setCurrentTime(now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }));
      setCurrentDate(now.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }));
    };
    updateDateTime();
    const interval = setInterval(updateDateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    async function loadStudentData() {
      if (user?.email) {
        try {
          const userResp = await fetch(`/api/user?email=${encodeURIComponent(user.email)}`);
          const userData = await userResp.json();

          if (userData.success && userData.user?.student) {
            const student = userData.user.student;
            const studentSection = student.section || '';
            const studentRoll = student.roll_no || '';

            setRollNumber(studentRoll || 'Not registered');
            setSection(studentSection);

            if (studentRoll && studentSection) {
              // Fetch today's timetable
              const timetableResp = await fetch(
                `/api/timetable?section=${encodeURIComponent(studentSection)}&day=${encodeURIComponent(todayDay)}`
              );
              const timetableData = await timetableResp.json();
              if (timetableData.success) {
                setTimetable(timetableData.timetable || []);
              }

              // Fetch attendance records for the student
              const attendanceResp = await fetch(
                `/api/attendance?roll_no=${encodeURIComponent(studentRoll)}`
              );
              const attendanceData = await attendanceResp.json();
              if (attendanceData.success) {
                // Normalize ISO date before comparing e.g. "2026-03-10T00:00:00.000Z" → "2026-03-10"
                const todayRecords = (attendanceData.attendance || []).filter(
                  (record: AttendanceRecord) => record.date?.split('T')[0] === todayDate
                );
                setAttendanceRecords(todayRecords);
              }
            }
          } else {
            setRollNumber('Not registered');
          }
        } catch (error) {
          console.error('Error loading student data:', error);
          setRollNumber('Error loading');
        } finally {
          setLoading(false);
        }
      } else {
        setLoading(false);
      }
    }
    loadStudentData();
  }, [user, todayDay, todayDate]);

  // Match by both subject AND section to avoid wrong record when same subject exists in multiple sections
  const getAttendanceData = () => {
    return timetable.map((entry) => {
      const record = attendanceRecords.find(
        (r) =>
          r.subject?.toLowerCase() === entry.subject?.toLowerCase() &&
          r.section?.toUpperCase() === section?.toUpperCase()
      );
      return {
        subject: entry.subject,
        status: record?.status || 'Not Marked',
        time: entry.startTime,
      };
    });
  };

  const getStats = () => {
    const data = getAttendanceData();
    const totalClasses = data.length;
    const presentCount = data.filter((d) => d.status === 'Present').length;
    const lateCount = data.filter((d) => d.status === 'Late').length;
    const absentCount = data.filter((d) => d.status === 'Absent').length;
    const notMarkedCount = data.filter((d) => d.status === 'Not Marked').length;
    return { totalClasses, presentCount, lateCount, absentCount, notMarkedCount };
  };

  const attendanceData = getAttendanceData();
  const stats = getStats();

  return (
    <div className="page-container">
      <h1 className="page-title">Dashboard</h1>

      <div className="welcome-card">
        <div className="welcome-content">
          <h2>Welcome, {user?.name || 'Student'}!</h2>
          <p className="roll-number">Roll Number: {rollNumber}</p>
          <p className="date-time">{currentDate} • {currentTime}</p>
        </div>
      </div>

      <div className="page-grid">
        <div className="card">
          <h3>Today's Attendance</h3>
          {loading ? (
            <p>Loading...</p>
          ) : attendanceData.length === 0 ? (
            <p>No classes scheduled for today.</p>
          ) : (
            <table className="attendance-table">
              <thead>
                <tr>
                  <th>Subject</th>
                  <th>Status</th>
                  <th>Time</th>
                </tr>
              </thead>
              <tbody>
                {attendanceData.map((record, idx) => (
                  <tr key={idx}>
                    <td>{record.subject}</td>
                    <td>
                      <span className={`status-badge ${record.status.toLowerCase().replace(' ', '-')}`}>
                        {record.status}
                      </span>
                    </td>
                    <td>{record.time}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="card">
          <h3>Today's Statistics</h3>
          <div className="stats-grid">
            <div className="stat-item">
              <span className="stat-value">{stats.totalClasses}</span>
              <span className="stat-label">Classes</span>
            </div>
            <div className="stat-item">
              <span className="stat-value">{stats.presentCount}</span>
              <span className="stat-label">Present</span>
            </div>
            <div className="stat-item">
              <span className="stat-value">{stats.lateCount}</span>
              <span className="stat-label">Late</span>
            </div>
            <div className="stat-item">
              <span className="stat-value">{stats.absentCount}</span>
              <span className="stat-label">Absent</span>
            </div>
            <div className="stat-item">
              <span className="stat-value">{stats.notMarkedCount}</span>
              <span className="stat-label">Not Marked</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}