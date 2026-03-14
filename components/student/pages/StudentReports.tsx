'use client';

import { useState, useEffect, useCallback } from 'react';
import '../../pages.css';

// ─── Types ────────────────────────────────────────────────────────────────────

interface StudentReportsProps {
  user: any;
}

interface AttendanceRecord {
  id: number;
  roll_no: string;
  date: string;
  status: string;
  section: string;
  subject: string;
  start_time: string;
  detection_time: string;
}

interface MonthlyData {
  month: string;
  year: number;
  attendance: number;
  present: number;
  late: number;
  absent: number;
  total: number;
}

interface SubjectStats {
  subject: string;
  present: number;
  late: number;
  absent: number;
  total: number;
  attendanceRate: number;
}

interface OverallStats {
  attendanceRate: number;
  present: number;
  late: number;
  absent: number;
  total: number;
}

// ─── Constants ────────────────────────────────────────────────────────────────

const MONTH_NAMES = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

const MAX_RETRIES = 3;
const RETRY_DELAY_MS = 1000;

// ─── Helpers ──────────────────────────────────────────────────────────────────

function getAttendanceColor(rate: number): string {
  if (rate >= 90) return '#10b981';
  if (rate >= 75) return '#f59e0b';
  return '#ef4444';
}

function getAttendanceLabel(rate: number): string {
  if (rate >= 90) return 'Excellent';
  if (rate >= 75) return 'Good';
  if (rate >= 60) return 'At Risk';
  return 'Critical';
}

/**
 * Safely parses a date string, returns null if invalid.
 */
function safeParseDate(dateStr: string): Date | null {
  if (!dateStr || typeof dateStr !== 'string') return null;
  const d = new Date(dateStr);
  return isNaN(d.getTime()) ? null : d;
}

/**
 * Normalizes status string to handle case inconsistencies from DB.
 */
function normalizeStatus(status: string): 'Present' | 'Late' | 'Absent' | 'Unknown' {
  if (!status) return 'Unknown';
  const s = status.trim().toLowerCase();
  if (s === 'present') return 'Present';
  if (s === 'late') return 'Late';
  if (s === 'absent') return 'Absent';
  return 'Unknown';
}

/**
 * Sleep utility for retry logic.
 */
function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function StudentReports({ user }: StudentReportsProps) {
  const [loading, setLoading]           = useState(true);
  const [error, setError]               = useState('');
  const [retrying, setRetrying]         = useState(false);
  const [monthlyData, setMonthlyData]   = useState<MonthlyData[]>([]);
  const [subjectStats, setSubjectStats] = useState<SubjectStats[]>([]);
  const [selectedSubject, setSelectedSubject] = useState<string>('All');
  const [currentStats, setCurrentStats] = useState<OverallStats>({
    attendanceRate: 0,
    present: 0,
    late: 0,
    absent: 0,
    total: 0,
  });

  // ── Data Processing ──────────────────────────────────────────────────────────

  const processAttendanceData = useCallback((records: AttendanceRecord[]) => {
    if (!records || records.length === 0) {
      setMonthlyData([]);
      setSubjectStats([]);
      setCurrentStats({ attendanceRate: 0, present: 0, late: 0, absent: 0, total: 0 });
      return;
    }

    // Normalize every record's status up front once — avoids repeated calls
    type NormalizedRecord = AttendanceRecord & { _status: 'Present' | 'Late' | 'Absent' | 'Unknown' };
    const normalizedRecords: NormalizedRecord[] = records.map((r) => ({
      ...r,
      _status: normalizeStatus(r.status),
    }));

    // Only keep records with a known valid status
    const withValidStatus = normalizedRecords.filter((r) => r._status !== 'Unknown');

    // ── Deduplicate: keep only the highest-id record per (roll_no + date + subject) ──
    // Real life: a student can only attend or miss a class once per day per subject.
    // If marked twice (e.g. face detected twice), keep the latest update (highest id).
    const dedupMap = new Map<string, typeof withValidStatus[0]>();
    withValidStatus.forEach((r) => {
      const key = `${r.roll_no}__${r.date}__${(r.subject || '').trim().toLowerCase()}`;
      const existing = dedupMap.get(key);
      if (!existing || r.id > existing.id) {
        dedupMap.set(key, r);
      }
    });
    const validRecords = Array.from(dedupMap.values());

    // Filter by selected subject
    const filteredRecords =
      selectedSubject === 'All'
        ? validRecords
        : validRecords.filter(
            (r) => r.subject?.trim().toLowerCase() === selectedSubject.toLowerCase()
          );

    // ── Subject-wise stats (always from ALL valid records, not filtered) ──
    const subjectMap = new Map<string, { present: number; late: number; absent: number }>();
    validRecords.forEach((record) => {
      const subj = record.subject?.trim() || 'Unknown Subject';
      if (!subjectMap.has(subj)) {
        subjectMap.set(subj, { present: 0, late: 0, absent: 0 });
      }
      const sd = subjectMap.get(subj)!;
      if (record._status === 'Present') sd.present++;
      else if (record._status === 'Late') sd.late++;
      else sd.absent++;
    });

    const subjectStatsArray: SubjectStats[] = Array.from(subjectMap.entries()).map(
      ([subject, data]) => {
        // total classes held = present + late + absent (each is one class)
        // attended = present + late (Late counts as full credit — student was there)
        // attendance% = attended / total * 100
        const total = data.present + data.late + data.absent;
        const attended = data.present + data.late;
        const attendanceRate =
          total > 0
            ? Math.round((attended / total) * 1000) / 10
            : 0;
        return { subject, ...data, total, attendanceRate };
      }
    );
    setSubjectStats(subjectStatsArray);

    // ── Monthly breakdown (from filtered records) ──
    const monthlyMap = new Map<
      string,
      { present: number; late: number; absent: number; year: number; monthIndex: number }
    >();

    filteredRecords.forEach((record) => {
      const date = safeParseDate(record.date);
      if (!date) return; // skip records with unparseable dates

      const monthKey = `${date.getFullYear()}-${String(date.getMonth()).padStart(2, '0')}`;
      if (!monthlyMap.has(monthKey)) {
        monthlyMap.set(monthKey, {
          present: 0,
          late: 0,
          absent: 0,
          year: date.getFullYear(),
          monthIndex: date.getMonth(),
        });
      }

      const md = monthlyMap.get(monthKey)!;
      if (record._status === 'Present') md.present++;
      else if (record._status === 'Late') md.late++;
      else md.absent++;
    });

    // Sort descending (newest first), take last 6 months
    const sortedMonths = Array.from(monthlyMap.entries())
      .sort((a, b) => b[0].localeCompare(a[0]))
      .slice(0, 6);

    const monthly: MonthlyData[] = sortedMonths.map(([, data]) => {
      // total classes held = present + late + absent
      // attended = present + late (Late = full credit)
      const total = data.present + data.late + data.absent;
      const attended = data.present + data.late;
      const attendance =
        total > 0
          ? Math.round((attended / total) * 1000) / 10
          : 0;
      return {
        month: MONTH_NAMES[data.monthIndex],
        year: data.year,
        attendance,
        present: data.present,
        late: data.late,
        absent: data.absent,
        total,
      };
    });

    // Reverse to show oldest → newest in chart
    setMonthlyData(monthly.reverse());

    // ── Overall stats (from filtered records) — count once, not three filter passes ──
    let totalPresent = 0;
    let totalLate    = 0;
    let totalAbsent  = 0;

    filteredRecords.forEach((r) => {
      if (r._status === 'Present') totalPresent++;
      else if (r._status === 'Late') totalLate++;
      else totalAbsent++;
    });

    // total classes held = present + late + absent
    // attended = present + late (Late = full credit, student was physically present)
    // attendance% = attended / total * 100  — matches real college formula
    const total = totalPresent + totalLate + totalAbsent;
    const attended = totalPresent + totalLate;
    const attendanceRate =
      total > 0 ? (attended / total) * 100 : 0;

    setCurrentStats({
      attendanceRate: Math.round(attendanceRate * 10) / 10,
      present: totalPresent,
      late: totalLate,
      absent: totalAbsent,
      total,
    });
  }, [selectedSubject]);

  // ── Fetch with retry ─────────────────────────────────────────────────────────

  const fetchAttendanceData = useCallback(async (attempt = 1) => {
    if (!user?.student?.roll_no) {
      setLoading(false);
      return;
    }

    try {
      setError('');
      if (attempt > 1) setRetrying(true);

      const rollNo = String(user.student.roll_no).trim();

      if (!rollNo) {
        setError('Invalid roll number. Please contact support.');
        setLoading(false);
        return;
      }

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000); // 10s timeout

      let response: Response;
      try {
        response = await fetch(
          `/api/attendance?roll_no=${encodeURIComponent(rollNo)}`,
          { signal: controller.signal }
        );
      } catch (fetchErr: any) {
        clearTimeout(timeoutId);
        if (fetchErr?.name === 'AbortError') {
          throw new Error('Request timed out. Please check your connection.');
        }
        throw fetchErr;
      } finally {
        clearTimeout(timeoutId);
      }

      // Handle non-OK HTTP responses
      if (!response.ok) {
        if (response.status === 404) {
          // No data found — not an error, just empty
          processAttendanceData([]);
          return;
        }
        if (response.status >= 500) {
          throw new Error(`Server error (${response.status}). Please try again later.`);
        }
        throw new Error(`Unexpected response (${response.status}).`);
      }

      let data: any;
      try {
        data = await response.json();
      } catch {
        throw new Error('Invalid response from server. Please try again.');
      }

      if (data.success && Array.isArray(data.attendance)) {
        processAttendanceData(data.attendance);
      } else if (data.success && !data.attendance) {
        // Success but no attendance key — treat as empty
        processAttendanceData([]);
      } else {
        // API returned success: false
        const apiMessage = data.message || 'Failed to load attendance data.';
        setError(apiMessage);
      }
    } catch (err: any) {
      console.error(`Error fetching attendance (attempt ${attempt}):`, err);

      // Retry on network errors, but not on validation/logical errors
      if (attempt < MAX_RETRIES && !err.message?.includes('timed out')) {
        await sleep(RETRY_DELAY_MS * attempt);
        return fetchAttendanceData(attempt + 1);
      }

      setError(err.message || 'Failed to load attendance data. Please refresh the page.');
    } finally {
      setLoading(false);
      setRetrying(false);
    }
  }, [user?.student?.roll_no, processAttendanceData]);

  // ── Effects ──────────────────────────────────────────────────────────────────

  useEffect(() => {
    fetchAttendanceData();
  }, [fetchAttendanceData]);

  // Re-process when subject filter changes (no refetch needed)
  useEffect(() => {
    // processAttendanceData is called inside fetchAttendanceData,
    // but when user changes the subject filter, we need to re-process
    // the existing data. We trigger a refetch which is cheap (cached by browser).
    if (!loading) {
      fetchAttendanceData();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedSubject]);

  // ── Unique subjects for filter dropdown ──────────────────────────────────────
  const subjectOptions = ['All', ...subjectStats.map((s) => s.subject)];

  // ─── Render States ────────────────────────────────────────────────────────────

  if (loading) {
    return (
      <div className="page-container">
        <h1 className="page-title">Reports & Analytics</h1>
        <div className="loading">
          {retrying ? 'Retrying...' : 'Loading attendance data...'}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="page-container">
        <h1 className="page-title">Reports & Analytics</h1>
        <div className="error-message">{error}</div>
        <button
          className="submit-btn"
          style={{ marginTop: 16, maxWidth: 200 }}
          onClick={() => {
            setLoading(true);
            fetchAttendanceData();
          }}
        >
          Retry
        </button>
      </div>
    );
  }

  if (!user?.student?.roll_no) {
    return (
      <div className="page-container">
        <h1 className="page-title">Reports & Analytics</h1>
        <div className="card">
          <p>Please complete your registration to view your attendance reports.</p>
        </div>
      </div>
    );
  }

  // ── Empty State ───────────────────────────────────────────────────────────────

  if (monthlyData.length === 0 && subjectStats.length === 0) {
    return (
      <div className="page-container">
        <h1 className="page-title">Reports & Analytics</h1>

        <div className="stats-cards">
          {[
            { icon: '📊', label: 'Attendance Rate', value: 'N/A', color: '#6b7280' },
            { icon: '✅', label: 'Present',         value: '0',   color: '#10b981' },
            { icon: '⏰', label: 'Late',            value: '0',   color: '#f59e0b' },
            { icon: '❌', label: 'Absent',          value: '0',   color: '#ef4444' },
          ].map(({ icon, label, value, color }) => (
            <div className="stat-card" key={label}>
              <div className="stat-card-header">
                <span className="stat-card-icon">{icon}</span>
                <h3>{label}</h3>
              </div>
              <div className="stat-card-value" style={{ color }}>{value}</div>
            </div>
          ))}
        </div>

        <div className="card">
          <h3>Monthly Attendance Summary</h3>
          <p>No attendance records found. Your attendance data will appear here once your faculty starts marking attendance.</p>
        </div>

        <div className="card">
          <h3>Attendance Graph</h3>
          <p>No attendance records to display.</p>
        </div>
      </div>
    );
  }

  // ── Main Render ───────────────────────────────────────────────────────────────

  return (
    <div className="page-container">
      <h1 className="page-title">Reports & Analytics</h1>

      {/* ── Stats Cards ── */}
      <div className="stats-cards">
        <div className="stat-card">
          <div className="stat-card-header">
            <span className="stat-card-icon">📊</span>
            <h3>Attendance Rate</h3>
          </div>
          <div
            className="stat-card-value"
            style={{ color: getAttendanceColor(currentStats.attendanceRate) }}
            title={getAttendanceLabel(currentStats.attendanceRate)}
          >
            {currentStats.total > 0
              ? `${currentStats.attendanceRate.toFixed(1)}%`
              : 'N/A'}
          </div>
          {currentStats.total > 0 && (
            <div style={{ fontSize: 12, color: getAttendanceColor(currentStats.attendanceRate), marginTop: 4 }}>
              {getAttendanceLabel(currentStats.attendanceRate)}
            </div>
          )}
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

      {/* ── Subject Filter ── */}
      {subjectOptions.length > 2 && (
        <div className="filter-section">
          <label htmlFor="subject-filter">Filter by Subject:</label>
          <select
            id="subject-filter"
            value={selectedSubject}
            onChange={(e) => setSelectedSubject(e.target.value)}
          >
            {subjectOptions.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          {selectedSubject !== 'All' && (
            <button
              className="edit-btn"
              onClick={() => setSelectedSubject('All')}
              style={{ fontSize: 12 }}
            >
              Clear Filter
            </button>
          )}
        </div>
      )}

      {/* ── Subject-wise Breakdown ── */}
      {subjectStats.length > 1 && (
        <div className="card">
          <h3>Subject-wise Attendance</h3>
          <div className="table-responsive">
            <table className="attendance-table">
              <thead>
                <tr>
                  <th>Subject</th>
                  <th>Attendance Rate</th>
                  <th>Present</th>
                  <th>Late</th>
                  <th>Absent</th>
                  <th>Total Classes</th>
                </tr>
              </thead>
              <tbody>
                {subjectStats.map((s, idx) => (
                  <tr key={idx}>
                    <td>{s.subject}</td>
                    <td>
                      <div className="progress-bar">
                        <div
                          className="progress-fill"
                          style={{
                            width: `${s.attendanceRate}%`,
                            background: getAttendanceColor(s.attendanceRate),
                          }}
                        />
                      </div>
                      <span style={{ color: getAttendanceColor(s.attendanceRate) }}>
                        {s.attendanceRate.toFixed(1)}%
                      </span>
                    </td>
                    <td><span className="badge-green">{s.present}</span></td>
                    <td><span className="badge-yellow">{s.late}</span></td>
                    <td><span className="badge-red">{s.absent}</span></td>
                    <td>{s.total}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── Monthly Summary Table ── */}
      <div className="card">
        <h3>
          Monthly Attendance Summary
          {selectedSubject !== 'All' && (
            <span style={{ fontSize: 13, fontWeight: 400, color: '#666', marginLeft: 8 }}>
              — {selectedSubject}
            </span>
          )}
        </h3>

        {monthlyData.length === 0 ? (
          <p style={{ color: '#999' }}>No records for the selected subject.</p>
        ) : (
          <div className="table-responsive">
            <table className="attendance-table">
              <thead>
                <tr>
                  <th>Month</th>
                  <th>Attendance Rate</th>
                  <th>Present</th>
                  <th>Late</th>
                  <th>Absent</th>
                  <th>Total Classes</th>
                </tr>
              </thead>
              <tbody>
                {monthlyData.map((data, idx) => (
                  <tr key={idx}>
                    <td>{data.month} {data.year}</td>
                    <td>
                      <div className="progress-bar">
                        <div
                          className="progress-fill"
                          style={{
                            width: `${data.attendance}%`,
                            background: getAttendanceColor(data.attendance),
                          }}
                        />
                      </div>
                      <span style={{ color: getAttendanceColor(data.attendance) }}>
                        {data.attendance.toFixed(1)}%
                      </span>
                    </td>
                    <td><span className="badge-green">{data.present}</span></td>
                    <td><span className="badge-yellow">{data.late}</span></td>
                    <td><span className="badge-red">{data.absent}</span></td>
                    <td>{data.total}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ── Attendance Graph ── */}
      <div className="card">
        <h3>
          Attendance Graph
          {selectedSubject !== 'All' && (
            <span style={{ fontSize: 13, fontWeight: 400, color: '#666', marginLeft: 8 }}>
              — {selectedSubject}
            </span>
          )}
        </h3>

        {monthlyData.length === 0 ? (
          <p style={{ color: '#999' }}>No records for the selected subject.</p>
        ) : (
          <>
            {/* Low attendance warning */}
            {currentStats.attendanceRate < 75 && currentStats.total > 0 && (
              <div
                style={{
                  background: 'rgba(239,68,68,0.08)',
                  border: '1px solid rgba(239,68,68,0.3)',
                  borderRadius: 8,
                  padding: '10px 14px',
                  marginBottom: 16,
                  fontSize: 13,
                  color: '#ef4444',
                  fontWeight: 600,
                }}
              >
                ⚠️ Your attendance is below 75%. You may be at risk of not meeting the minimum requirement.
              </div>
            )}

            <div className="chart-container">
              {/* Y-axis labels */}
              <div style={{ display: 'flex', gap: 0 }}>
                <div style={{
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  paddingBottom: 28,
                  paddingRight: 8,
                  fontSize: 11,
                  color: '#999',
                  textAlign: 'right',
                  minWidth: 32,
                  height: 198, // matches bar-wrapper (150px) + padding
                }}>
                  {['100%', '75%', '50%', '25%', '0%'].map((label) => (
                    <span key={label}>{label}</span>
                  ))}
                </div>

                <div className="simple-chart" style={{ flex: 1 }}>
                  {monthlyData.map((data, idx) => (
                    <div key={idx} className="chart-bar">
                      <div className="bar-label">{data.month}</div>
                      <div className="bar-wrapper">
                        <div
                          className="bar"
                          style={{
                            height: `${Math.max(data.attendance, 2)}%`, // min 2% so bar is always visible
                            background: getAttendanceColor(data.attendance),
                          }}
                          title={`${data.month} ${data.year}: ${data.attendance.toFixed(1)}% (${data.present}P / ${data.late}L / ${data.absent}A)`}
                        />
                      </div>
                      <div className="bar-value">{data.attendance.toFixed(0)}%</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Legend */}
              <div style={{ display: 'flex', gap: 20, justifyContent: 'center', marginTop: 12, flexWrap: 'wrap' }}>
                {[
                  { color: '#10b981', label: '≥ 90% Excellent' },
                  { color: '#f59e0b', label: '75–89% Good' },
                  { color: '#ef4444', label: '< 75% At Risk' },
                ].map(({ color, label }) => (
                  <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: '#666' }}>
                    <div style={{ width: 12, height: 12, borderRadius: 2, background: color }} />
                    {label}
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}