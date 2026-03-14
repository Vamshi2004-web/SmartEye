'use client';

import { useState, useEffect } from 'react';
import '../../pages.css';

interface FacultyHomeProps {
  user: any;
}

interface ClassAttendance {
  class: string;
  present: number;
  absent: number;
  late: number;
  total: number;
  section: string;
  subject: string;
}

export default function FacultyHome({ user }: FacultyHomeProps) {
  const [currentTime, setCurrentTime] = useState('');
  const [currentDate, setCurrentDate] = useState('');
  const [facultyId, setFacultyId] = useState('Loading...');
  const [classAttendance, setClassAttendance] = useState<ClassAttendance[]>([]);
  const [stats, setStats] = useState({ classesToday: 0, totalStudents: 0, absent: 0 });
  const [loading, setLoading] = useState(true);
  const [students, setStudents] = useState<Record<string, string>>({});

  // Get today's date in YYYY-MM-DD format
  const getTodayDate = () => {
    const today = new Date();
    return today.toISOString().split('T')[0];
  };

  // Fetch all students for name lookup
  useEffect(() => {
    async function fetchStudents() {
      try {
        const resp = await fetch('/api/students');
        const data = await resp.json();
        if (data.success && data.students) {
          const studentMap: Record<string, string> = {};
          data.students.forEach((s: any) => {
            studentMap[s.roll_no] = s.full_name;
          });
          setStudents(studentMap);
        }
      } catch (err) {
        console.error('Error fetching students:', err);
      }
    }
    fetchStudents();
  }, []);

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
    async function loadFacultyId() {
      if (user?.email) {
        try {
          const resp = await fetch(`/api/user?email=${encodeURIComponent(user.email)}`);
          const data = await resp.json();
          if (data.success && data.user?.faculty) {
            setFacultyId(data.user.faculty.faculty_id || 'Not registered');
          } else {
            setFacultyId('Not registered');
          }
        } catch (error) {
          console.error('Error loading faculty ID:', error);
          setFacultyId('Error loading');
        }
      }
    }
    loadFacultyId();
  }, [user]);

  // Fetch real attendance data
  useEffect(() => {
    async function loadAttendanceData() {
      if (!user?.email) return;
      
      setLoading(true);
      try {
        // Get faculty's assigned subjects/sections
        const subjectsResp = await fetch(`/api/faculty-subjects?email=${encodeURIComponent(user.email)}`);
        const subjectsData = await subjectsResp.json();
        
        if (!subjectsData.success || !subjectsData.subjects || subjectsData.subjects.length === 0) {
          setLoading(false);
          return;
        }

        const assignedSections = subjectsData.subjects.map((s: any) => s.section);
        const assignedSubjects = subjectsData.subjects.map((s: any) => s.subject);
        
        // Get today's date
        const today = getTodayDate();
        
        // Fetch all attendance for today
        const attendanceResp = await fetch('/api/attendance');
        const attendanceData = await attendanceResp.json();
        
        if (!attendanceData.success) {
          setLoading(false);
          return;
        }

        const allAttendance = attendanceData.attendance || [];
        
        // Filter attendance for today and for faculty's assigned sections/subjects
        const hasAssignments = assignedSections.length > 0 || assignedSubjects.length > 0;
        const todayAttendance = allAttendance.filter((record: any) => {
          const recordDate = record.date ? record.date.split('T')[0] : record.date;
          const sectionMatch = !hasAssignments || assignedSections.includes(record.section);
          const subjectMatch = !hasAssignments || assignedSubjects.includes(record.subject);
          return recordDate === today && sectionMatch && subjectMatch;
        });

        // Group by section and subject
        const classMap = new Map<string, { present: number; absent: number; late: number; total: Set<string> }>();
        
        todayAttendance.forEach((record: any) => {
          const key = `${record.section}-${record.subject}`;
          if (!classMap.has(key)) {
            classMap.set(key, { present: 0, absent: 0, late: 0, total: new Set() });
          }
          const classData = classMap.get(key)!;
          classData.total.add(record.roll_no);
          
          const status = record.status ? record.status.toLowerCase() : '';
          if (status === 'present') {
            classData.present++;
          } else if (status === 'absent') {
            classData.absent++;
          } else if (status === 'late') {
            classData.late++;
          }
        });

        // Convert to array
        const classAttendanceData: ClassAttendance[] = [];
        let totalAbsent = 0;
        
        subjectsData.subjects.forEach((subj: any) => {
          const key = `${subj.section}-${subj.subject}`;
          const classData = classMap.get(key);
          
          if (classData) {
            classAttendanceData.push({
              class: `${subj.subject} - Section ${subj.section}`,
              present: classData.present,
              absent: classData.absent,
              late: classData.late,
              total: classData.total.size,
              section: subj.section,
              subject: subj.subject
            });
            totalAbsent += classData.absent;
          } else {
            classAttendanceData.push({
              class: `${subj.subject} - Section ${subj.section}`,
              present: 0,
              absent: 0,
              late: 0,
              total: 0,
              section: subj.section,
              subject: subj.subject
            });
          }
        });

        setClassAttendance(classAttendanceData);
        
        // Calculate stats
        const totalStudents = classAttendanceData.reduce((sum, c) => sum + c.total, 0);
        setStats({
          classesToday: classAttendanceData.length,
          totalStudents,
          absent: totalAbsent
        });
        
      } catch (error) {
        console.error('Error loading attendance data:', error);
      } finally {
        setLoading(false);
      }
    }
    
    loadAttendanceData();
  }, [user]);

  return (
    <div className="page-container">
      <h1 className="page-title">Dashboard</h1>

      <div className="welcome-card">
        <div className="welcome-content">
          <h2>Welcome, {user?.name || 'Faculty'}!</h2>
          <p className="roll-number">Faculty ID: {facultyId}</p>
          <p className="date-time">{currentDate} • {currentTime}</p>
        </div>
      </div>

      <div className="page-grid">
        <div className="card">
          <h3>Today's Classes Attendance</h3>
          {loading ? (
            <p>Loading...</p>
          ) : classAttendance.length > 0 ? (
            <table className="attendance-table">
              <thead>
                <tr>
                  <th>Class</th>
                  <th>Present</th>
                  <th>Absent</th>
                  <th>Late</th>
                </tr>
              </thead>
              <tbody>
                {classAttendance.map((record, idx) => (
                  <tr key={idx}>
                    <td>{record.class}</td>
                    <td><span className="badge-green">{record.present}</span></td>
                    <td><span className="badge-red">{record.absent}</span></td>
                    <td><span className="badge-yellow">{record.late}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p>No classes scheduled for today</p>
          )}
        </div>

        <div className="card">
          <h3>Quick Statistics</h3>
          <div className="stats-grid">
            <div className="stat-item">
              <span className="stat-value">{stats.classesToday}</span>
              <span className="stat-label">Classes Today</span>
            </div>
            <div className="stat-item">
              <span className="stat-value">{stats.totalStudents}</span>
              <span className="stat-label">Total Students</span>
            </div>
            <div className="stat-item">
              <span className="stat-value">{stats.absent}</span>
              <span className="stat-label">Absent</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
