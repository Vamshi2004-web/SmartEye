'use client';

import { useState, useEffect } from 'react';
import '../../pages.css';

interface FacultyReportsProps {
  user: any;
}

interface MonthlyData {
  month: string;
  attendance: number;
  present: number;
  late: number;
  absent: number;
}

interface StudentAttendance {
  roll_no: string;
  name: string;
  section: string;
  subject: string;
  date: string;
  status: string;
}

export default function FacultyReports({ user }: FacultyReportsProps) {
  const [monthlyData, setMonthlyData] = useState<MonthlyData[]>([]);
  const [attendanceRecords, setAttendanceRecords] = useState<any[]>([]);
  const [filteredRecords, setFilteredRecords] = useState<StudentAttendance[]>([]);
  const [selectedSection, setSelectedSection] = useState('All');
  const [selectedSubject, setSelectedSubject] = useState('All');
  const [selectedDate, setSelectedDate] = useState('');
  const [currentStats, setCurrentStats] = useState({ attendanceRate: 0, present: 0, late: 0, absent: 0 });
  const [assignedSubjects, setAssignedSubjects] = useState<string[]>([]);
  const [assignedSections, setAssignedSections] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [students, setStudents] = useState<any[]>([]);
  const [studentMap, setStudentMap] = useState<Record<string, string>>({});

  // Fetch all students for name lookup
  useEffect(() => {
    async function fetchStudents() {
      try {
        const resp = await fetch('/api/students');
        const data = await resp.json();
        if (data.success && data.students) {
          setStudents(data.students);
          const map: Record<string, string> = {};
          data.students.forEach((s: any) => {
            map[s.roll_no] = s.full_name;
          });
          setStudentMap(map);
        }
      } catch (err) {
        console.error('Error fetching students:', err);
      }
    }
    fetchStudents();
  }, []);

  // Fetch faculty's assigned subjects/sections on mount
  useEffect(() => {
    async function fetchAssignedSubjects() {
      if (!user?.email) return;
      try {
        const resp = await fetch(`/api/faculty-subjects?email=${encodeURIComponent(user.email)}`);
        const data = await resp.json();
        if (data.success && data.subjects) {
          const sections = [...new Set(data.subjects.map((s: any) => String(s.section)))] as string[];
          const subjects = [...new Set(data.subjects.map((s: any) => String(s.subject)))] as string[];
          setAssignedSections(sections);
          setAssignedSubjects(subjects);
        }
      } catch (err) {
        console.error('Error fetching assigned subjects:', err);
      }
    }
    fetchAssignedSubjects();
  }, [user]);

  // Load all attendance records
  useEffect(() => {
    async function loadAttendance() {
      try {
        const resp = await fetch('/api/attendance');
        const data = await resp.json();
        if (data.success) {
          setAttendanceRecords(data.attendance || []);
        }
      } catch (err) {
        console.error('load attendance error', err);
      }
    }
    loadAttendance();
  }, []);

  // Filter and compute stats whenever records or filters change
  useEffect(() => {
    if (attendanceRecords.length === 0 && students.length === 0) {
      setLoading(false);
      return;
    }

    const filterSection = selectedSection === 'All' ? '' : selectedSection.replace('Section ', '');
    const filterSubject = selectedSubject === 'All' ? '' : selectedSubject;
    const hasAssignments = assignedSections.length > 0 || assignedSubjects.length > 0;

    // Helper: check if a record belongs to this faculty's assignments
    const isFacultyRecord = (r: any) => {
      if (!hasAssignments) return true;
      return assignedSections.includes(r.section) && assignedSubjects.includes(r.subject);
    };

    // Normalize date from ISO string to YYYY-MM-DD
    const normalizeDate = (d: string) => (d ? d.split('T')[0] : '');

    // Base filter: faculty assignments + section + subject (NOT date yet — date applied separately for stats)
    const baseFiltered = attendanceRecords.filter((r: any) => {
      const sectionMatch = !filterSection || r.section === filterSection;
      const subjectMatch = !filterSubject || r.subject === filterSubject;
      return sectionMatch && subjectMatch && isFacultyRecord(r);
    });

    // Full filtered (including date) — used for table display
    const dateFiltered = baseFiltered.filter((r: any) => {
      return !selectedDate || normalizeDate(r.date) === selectedDate;
    });

    // ─── STATS CALCULATION ───────────────────────────────────────────────────
    // Correct approach: count unique students per status on the selected day (or overall unique per record).
    // For "no date" mode: count each attendance record (one record = one class session entry).
    // Present % = present records / total records (present + late + absent).

    let present = 0, late = 0, absent = 0;

    if (selectedDate) {
      // When a specific date is chosen, count unique students by status
      const presentSet = new Set<string>();
      const lateSet = new Set<string>();
      const absentSet = new Set<string>();

      dateFiltered.forEach((r: any) => {
        const status = (r.status || '').toLowerCase();
        if (status === 'present') presentSet.add(r.roll_no);
        else if (status === 'late') lateSet.add(r.roll_no);
        else if (status === 'absent') absentSet.add(r.roll_no);
      });

      // Students in selected section who have NO record at all → also absent
      const sectionStudents = filterSection
        ? students.filter((s: any) => s.section === filterSection)
        : students;

      const recordedRollNos = new Set(dateFiltered.map((r: any) => r.roll_no));
      sectionStudents.forEach((s: any) => {
        if (!recordedRollNos.has(s.roll_no)) {
          absentSet.add(s.roll_no);
        }
      });

      // A student could appear in both present and absent sets if there's data inconsistency.
      // Present/Late take priority over absent.
      presentSet.forEach(id => absentSet.delete(id));
      lateSet.forEach(id => absentSet.delete(id));

      present = presentSet.size;
      late = lateSet.size;
      absent = absentSet.size;
    } else {
      // No date selected: count all records across all days
      present = baseFiltered.filter((r: any) => (r.status || '').toLowerCase() === 'present').length;
      late = baseFiltered.filter((r: any) => (r.status || '').toLowerCase() === 'late').length;
      absent = baseFiltered.filter((r: any) => (r.status || '').toLowerCase() === 'absent').length;
    }

    // FIX: Attendance rate = (present + late) / total recorded × 100
    // "Late" students were physically present, so they count toward attendance.
    const total = present + late + absent;
    const rate = total > 0 ? ((present + late) / total) * 100 : 0;

    setCurrentStats({ attendanceRate: rate, present, late, absent });

    // ─── TABLE RECORDS ────────────────────────────────────────────────────────
    const studentRecords: StudentAttendance[] = [];

    if (selectedDate) {
      // Step 1: Add all students who have attendance records for this date
      const recordedRollNos = new Set<string>();
      dateFiltered.forEach((r: any) => {
        recordedRollNos.add(r.roll_no);
        studentRecords.push({
          roll_no: r.roll_no || '',
          name: studentMap[r.roll_no] || r.full_name || r.name || 'Unknown',
          section: r.section || filterSection || '',
          subject: r.subject || filterSubject || '',
          date: normalizeDate(r.date) || selectedDate,
          status: r.status || '',
        });
      });

      // Step 2: If a section is selected, add students with NO record as Absent
      if (filterSection) {
        // Try both "A" and "Section A" formats to handle API inconsistency
        const sectionStudents = students.filter((s: any) =>
          s.section === filterSection ||
          s.section === `Section ${filterSection}` ||
          `Section ${s.section}` === filterSection
        );

        sectionStudents.forEach((student: any) => {
          if (!recordedRollNos.has(student.roll_no)) {
            studentRecords.push({
              roll_no: student.roll_no,
              name: studentMap[student.roll_no] || student.full_name || 'Unknown',
              section: filterSection,
              subject: filterSubject || '',
              date: selectedDate,
              status: 'Absent',
            });
          }
        });
      }
    } else {
      // No date selected: show all matching attendance records
      dateFiltered.forEach((r: any) => {
        studentRecords.push({
          roll_no: r.roll_no || '',
          name: studentMap[r.roll_no] || r.full_name || r.name || 'Unknown',
          section: r.section || '',
          subject: r.subject || '',
          date: normalizeDate(r.date),
          status: r.status || '',
        });
      });
    }

    setFilteredRecords(studentRecords);

    // ─── MONTHLY SUMMARY ──────────────────────────────────────────────────────
    // FIX: Group by month+day+section+subject to get unique session counts,
    // then aggregate present/late/absent per month correctly.
    // Each record is one student's attendance for one session — count them directly.
    const monthMap = new Map<string, { present: number; late: number; absent: number }>();

    baseFiltered.forEach((record: any) => {
      if (!record.date) return;
      const date = new Date(normalizeDate(record.date));
      if (isNaN(date.getTime())) return;

      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;

      if (!monthMap.has(monthKey)) {
        monthMap.set(monthKey, { present: 0, late: 0, absent: 0 });
      }

      const m = monthMap.get(monthKey)!;
      const status = (record.status || '').toLowerCase();
      if (status === 'present') m.present++;
      else if (status === 'late') m.late++;
      else if (status === 'absent') m.absent++;
    });

    const monthly: MonthlyData[] = [];
    monthMap.forEach((data, key) => {
      const date = new Date(key + '-01');
      const monthName = date.toLocaleString('default', { month: 'short', year: 'numeric' });
      // FIX: rate = (present + late) / total — consistent with top stats
      const monthTotal = data.present + data.late + data.absent;
      const monthRate = monthTotal > 0 ? ((data.present + data.late) / monthTotal) * 100 : 0;
      monthly.push({
        month: monthName,
        attendance: Math.round(monthRate),
        present: data.present,
        late: data.late,
        absent: data.absent,
      });
    });

    // Sort chronologically
    monthly.sort((a, b) => new Date(a.month).getTime() - new Date(b.month).getTime());

    setMonthlyData(monthly);
    setLoading(false);
  }, [attendanceRecords, selectedSection, selectedSubject, selectedDate, assignedSections, assignedSubjects, students, studentMap]);

  const getAttendanceColor = (rate: number) => {
    if (rate >= 90) return '#10b981';
    if (rate >= 75) return '#f59e0b';
    return '#ef4444';
  };

  return (
    <div className="page-container">
      <h1 className="page-title">Reports & Analytics</h1>

      <div className="filter-section">
        <label>Filter by Section:</label>
        <select value={selectedSection} onChange={(e) => { setSelectedSection(e.target.value); setSelectedDate(''); }}>
          <option value="All">All Sections</option>
          {assignedSections.length > 0 ? (
            assignedSections.map(section => (
              <option key={section} value={`Section ${section}`}>Section {section}</option>
            ))
          ) : (
            <>
              <option value="Section A">Section A</option>
              <option value="Section B">Section B</option>
              <option value="Section C">Section C</option>
              <option value="Section D">Section D</option>
            </>
          )}
        </select>

        <label>Filter by Subject:</label>
        <select value={selectedSubject} onChange={(e) => { setSelectedSubject(e.target.value); setSelectedDate(''); }}>
          <option value="All">All Subjects</option>
          {assignedSubjects.length > 0 ? (
            assignedSubjects.map(sub => (
              <option key={sub} value={sub}>{sub}</option>
            ))
          ) : (
            <>
              <option value="DSA">DSA</option>
              <option value="AI">AI</option>
              <option value="CN">CN</option>
              <option value="ML">ML</option>
              <option value="OS">OS</option>
              <option value="WD">WD</option>
            </>
          )}
        </select>

        <label>Filter by Date:</label>
        <input
          type="date"
          value={selectedDate}
          onChange={(e) => setSelectedDate(e.target.value)}
          className="date-input"
        />
      </div>

      {loading ? (
        <p>Loading...</p>
      ) : (
        <>
          <div className="stats-cards">
            <div className="stat-card">
              <div className="stat-card-header">
                <span className="stat-card-icon">📊</span>
                <h3>Attendance Rate</h3>
              </div>
              <div className="stat-card-value" style={{ color: getAttendanceColor(currentStats.attendanceRate) }}>
                {currentStats.attendanceRate.toFixed(1)}%
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-card-header">
                <span className="stat-card-icon">✅</span>
                <h3>Present</h3>
              </div>
              <div className="stat-card-value" style={{ color: '#10b981' }}>
                {currentStats.present}
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-card-header">
                <span className="stat-card-icon">⏰</span>
                <h3>Late</h3>
              </div>
              <div className="stat-card-value" style={{ color: '#f59e0b' }}>
                {currentStats.late}
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-card-header">
                <span className="stat-card-icon">❌</span>
                <h3>Absent</h3>
              </div>
              <div className="stat-card-value" style={{ color: '#ef4444' }}>
                {currentStats.absent}
              </div>
            </div>
          </div>

          <div className="card">
            <h3>Monthly Attendance Summary - All Students</h3>
            <div className="table-responsive">
              {monthlyData.length > 0 ? (
                <table className="attendance-table">
                  <thead>
                    <tr>
                      <th>Month</th>
                      <th>Attendance Rate</th>
                      <th>Present</th>
                      <th>Late</th>
                      <th>Absent</th>
                    </tr>
                  </thead>
                  <tbody>
                    {monthlyData.map((data, idx) => (
                      <tr key={idx}>
                        <td>{data.month}</td>
                        <td>
                          <div className="progress-bar">
                            <div
                              className="progress-fill"
                              style={{
                                width: `${data.attendance}%`,
                                background: getAttendanceColor(data.attendance)
                              }}
                            />
                          </div>
                          {data.attendance}%
                        </td>
                        <td><span className="badge-green">{data.present}</span></td>
                        <td><span className="badge-yellow">{data.late}</span></td>
                        <td><span className="badge-red">{data.absent}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <p>No monthly data available</p>
              )}
            </div>
          </div>

          <div className="card">
            <h3>Attendance Graph - All Students</h3>
            <div className="chart-container">
              {monthlyData.length > 0 ? (
                <div className="simple-chart">
                  {monthlyData.map((data, idx) => (
                    <div key={idx} className="chart-bar">
                      <div className="bar-label">{data.month}</div>
                      <div className="bar-wrapper">
                        <div
                          className="bar"
                          style={{
                            height: `${data.attendance}%`,
                            background: getAttendanceColor(data.attendance)
                          }}
                          title={`${data.attendance}%`}
                        />
                      </div>
                      <div className="bar-value">{data.attendance}%</div>
                    </div>
                  ))}
                </div>
              ) : (
                <p>No graph data available</p>
              )}
            </div>
          </div>

          <div className="card">
            <h3>Student Attendance Details</h3>
            <div className="table-responsive">
              {filteredRecords.length > 0 ? (
                <table className="attendance-table">
                  <thead>
                    <tr>
                      <th>Roll No</th>
                      <th>Name</th>
                      <th>Section</th>
                      <th>Subject</th>
                      <th>Date</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredRecords.map((record, idx) => (
                      <tr key={idx}>
                        <td>{record.roll_no}</td>
                        <td>{record.name}</td>
                        <td>{record.section}</td>
                        <td>{record.subject}</td>
                        <td>{record.date}</td>
                        <td>
                          {(record.status || '').toLowerCase() === 'present' ? (
                            <span className="badge-green">{record.status}</span>
                          ) : (record.status || '').toLowerCase() === 'absent' ? (
                            <span className="badge-red">{record.status}</span>
                          ) : (record.status || '').toLowerCase() === 'late' ? (
                            <span className="badge-yellow">{record.status}</span>
                          ) : (
                            <span>{record.status}</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <p>No student records available</p>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}