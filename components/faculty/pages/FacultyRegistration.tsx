'use client';

import { useState, useRef, useEffect } from 'react';
import '../../pages.css';

interface SectionSubjectPair {
  section: string;
  subject: string;
}

interface FacultyRegistrationProps {
  user: any;
}

export default function FacultyRegistration({ user }: FacultyRegistrationProps) {
  const [photo, setPhoto]                   = useState<string | null>(null);
  const [facultyId, setFacultyId]           = useState('');
  const [department, setDepartment]         = useState('');
  const [specialization, setSpecialization] = useState('');
  const [pairs, setPairs]                   = useState<SectionSubjectPair[]>([]);
  const [newSection, setNewSection]         = useState('');
  const [newSubject, setNewSubject]         = useState('');
  const [phone, setPhone]                   = useState('');
  const [address, setAddress]               = useState('');
  const [office, setOffice]                 = useState('');
  const [message, setMessage]               = useState<string | null>(null);
  const [isError, setIsError]               = useState(false);
  const [loading, setLoading]               = useState(true);
  const [submitting, setSubmitting]         = useState(false);

  // Registration state
  const [isRegistered, setIsRegistered]       = useState(false);
  const [existingFaculty, setExistingFaculty] = useState<any>(null);
  const [isEditing, setIsEditing]             = useState(false);

  const cameraInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef   = useRef<HTMLInputElement>(null);

  const sections = ['A', 'B', 'C', 'D'];
  const subjects = ['DS', 'WD', 'DB', 'AI', 'CN', 'ML', 'OS', 'SE', 'COA', 'DM'];

  // ── Check registration status on mount ──────────────────────────────────────
  useEffect(() => {
    const checkRegistration = async () => {
      if (!user?.email) {
        setLoading(false);
        return;
      }

      try {
        const res  = await fetch(`/api/register-faculty?email=${encodeURIComponent(user.email)}`);
        const data = await res.json();

        if (data.success && data.registered && data.faculty) {
          setIsRegistered(true);
          setExistingFaculty(data.faculty);
          // Pre-fill form fields for editing
          setFacultyId(data.faculty.faculty_id     || '');
          setDepartment(data.faculty.department    || '');
          setSpecialization(data.faculty.specialization || '');
          setPhone(data.faculty.phone              || '');
          setAddress(data.faculty.address          || '');
          setOffice(data.faculty.office            || '');
          // Load existing pairs
          if (data.faculty.facultySubjects?.length > 0) {
            setPairs(data.faculty.facultySubjects.map((item: any) => ({
              section: item.section,
              subject: item.subject,
            })));
          } else if (data.faculty.sectionsubject) {
            try {
              const parsed = JSON.parse(data.faculty.sectionsubject);
              if (Array.isArray(parsed)) setPairs(parsed);
            } catch { /* ignore parse error */ }
          }
        }
      } catch (err) {
        console.error('Error checking faculty registration:', err);
      } finally {
        setLoading(false);
      }
    };

    checkRegistration();
  }, [user?.email]);

  // ── Pair management ──────────────────────────────────────────────────────────
  const addPair = () => {
    if (!newSection || !newSubject) {
      setMessage('Please select both section and subject');
      setIsError(true);
      return;
    }
    const exists = pairs.some((p) => p.section === newSection && p.subject === newSubject);
    if (exists) {
      setMessage('This section-subject pair already exists');
      setIsError(true);
      return;
    }
    setPairs([...pairs, { section: newSection, subject: newSubject }]);
    setNewSection('');
    setNewSubject('');
    setMessage(null);
  };

  const removePair = (index: number) => setPairs(pairs.filter((_, i) => i !== index));

  // ── Photo handlers (kept from original) ────────────────────────────────────
  const handlePhotoCapture = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => setPhoto(event.target?.result as string);
      reader.readAsDataURL(file);
    }
  };

  const handleUploadClick  = () => fileInputRef.current?.click();
  const handleCameraClick  = () => cameraInputRef.current?.click();
  const handleRemovePhoto  = () => setPhoto(null);

  const dataURLToBlob = (dataURL: string) => {
    const arr  = dataURL.split(',');
    const mime = arr[0].match(/:(.*?);/)?.[1] || '';
    const bstr = atob(arr[1]);
    let n = bstr.length;
    const u8arr = new Uint8Array(n);
    while (n--) u8arr[n] = bstr.charCodeAt(n);
    return new Blob([u8arr], { type: mime });
  };

  // ── Submit handler ──────────────────────────────────────────────────────────
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    setIsError(false);

    if (!facultyId.trim()) {
      setMessage('Faculty ID is required');
      setIsError(true);
      return;
    }
    if (!user?.email) {
      setMessage('User email is missing. Please log in again.');
      setIsError(true);
      return;
    }

    setSubmitting(true);

    // ── Photo upload (kept from original) ──
    if (photo && facultyId && user?.email) {
      try {
        const blob     = dataURLToBlob(photo);
        const formData = new FormData();
        formData.append('photo', blob, `${facultyId}.jpg`);
        formData.append('roll_no', facultyId);
        formData.append('student_name', user.name || '');
        await fetch('/api/upload-photo', { method: 'POST', body: formData });
      } catch (err) {
        console.error('upload error', err);
        // Continue without photo
      }
    }

    try {
      const body = {
        faculty_id:     facultyId,
        full_name:      user.name || '',
        email:          user.email,
        department,
        specialization,
        sectionsubject: JSON.stringify(pairs),
        phone,
        address,
        office,
      };

      // If already registered — use PUT to update
      const method = isRegistered && isEditing ? 'PUT' : 'POST';
      const res    = await fetch('/api/register-faculty', {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json();

      if (data.success) {
        setMessage(isEditing ? 'Profile updated successfully' : 'Registration saved successfully');
        setIsError(false);
        setIsRegistered(true);
        setIsEditing(false);
        setExistingFaculty((prev: any) => ({
          ...prev,
          department,
          specialization,
          phone,
          address,
          office,
          facultySubjects: pairs,
        }));
        window.dispatchEvent(new CustomEvent('userDataUpdated', { detail: { email: user.email } }));
      } else if (data.alreadyRegistered) {
        setMessage(data.message);
        setIsError(true);
        setIsRegistered(true);
        // Re-fetch to get existing faculty data
        const check     = await fetch(`/api/register-faculty?email=${encodeURIComponent(user.email)}`);
        const checkData = await check.json();
        if (checkData.faculty) setExistingFaculty(checkData.faculty);
      } else {
        setMessage(data.message || 'Registration failed');
        setIsError(true);
      }
    } catch (err) {
      console.error('registration error', err);
      setMessage('Unable to reach server');
      setIsError(true);
    } finally {
      setSubmitting(false);
    }
  };

  // ── Loading state ───────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="page-container">
        <h1 className="page-title">Registration</h1>
        <div className="loading">Checking registration status...</div>
      </div>
    );
  }

  // ── Already registered — show profile card ──────────────────────────────────
  if (isRegistered && !isEditing) {
    const displayPairs: SectionSubjectPair[] = existingFaculty?.facultySubjects?.length > 0
      ? existingFaculty.facultySubjects
      : (() => {
          try { return JSON.parse(existingFaculty?.sectionsubject || '[]'); }
          catch { return []; }
        })();

    return (
      <div className="page-container">
        <h1 className="page-title">Registration</h1>

        <div className="card">
          {/* Already registered banner */}
          <div style={{
            background: 'rgba(16, 185, 129, 0.08)',
            border: '1px solid rgba(16, 185, 129, 0.3)',
            borderRadius: 8,
            padding: '12px 16px',
            marginBottom: 20,
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            fontSize: 14,
            color: '#10b981',
            fontWeight: 600,
          }}>
            ✅ You are already registered
          </div>

          <h3>Your Profile</h3>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 12 }}>
            {[
              { label: 'Full Name',       value: existingFaculty?.full_name      || user?.name  || '—' },
              { label: 'Email',           value: existingFaculty?.email          || user?.email || '—' },
              { label: 'Faculty ID',      value: existingFaculty?.faculty_id     || '—' },
              { label: 'Department',      value: existingFaculty?.department     || '—' },
              { label: 'Specialization',  value: existingFaculty?.specialization || '—' },
              { label: 'Phone',           value: existingFaculty?.phone          || '—' },
              { label: 'Office',          value: existingFaculty?.office         || '—' },
              { label: 'Address',         value: existingFaculty?.address        || '—' },
            ].map(({ label, value }) => (
              <div key={label} style={{
                display: 'flex',
                justifyContent: 'space-between',
                padding: '10px 0',
                borderBottom: '1px solid #f0f0f0',
                fontSize: 14,
              }}>
                <span style={{ color: '#666', fontWeight: 600 }}>{label}</span>
                <span style={{ color: '#1a1a1a' }}>{value}</span>
              </div>
            ))}
          </div>

          {/* Section-Subject pairs */}
          {displayPairs.length > 0 && (
            <div style={{ marginTop: 16 }}>
              <div style={{ fontWeight: 600, color: '#666', fontSize: 14, marginBottom: 10 }}>
                Section-Subject Assignments
              </div>
              <div className="pairs-display">
                {displayPairs.map((pair, idx) => (
                  <div key={idx} className="pair-tag">
                    Section {pair.section} — {pair.subject}
                  </div>
                ))}
              </div>
            </div>
          )}

          <button
            className="edit-btn"
            style={{ marginTop: 20 }}
            onClick={() => { setIsEditing(true); setMessage(null); }}
          >
            ✏️ Edit Profile
          </button>
        </div>
      </div>
    );
  }

  // ── Registration / Edit form ────────────────────────────────────────────────
  return (
    <div className="page-container">
      <h1 className="page-title">Registration</h1>

      <div className="card">
        <h3>{isEditing ? 'Edit Profile' : 'Faculty Registration'}</h3>

        {isEditing && (
          <div style={{
            background: 'rgba(79, 70, 229, 0.06)',
            border: '1px solid rgba(79, 70, 229, 0.2)',
            borderRadius: 8,
            padding: '10px 14px',
            marginBottom: 16,
            fontSize: 13,
            color: '#4f46e5',
          }}>
            ℹ️ Faculty ID cannot be changed. Contact admin if needed.
          </div>
        )}

        <form className="form-container" onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Full Name</label>
            <input type="text" placeholder="Enter your full name" defaultValue={user?.name} disabled />
          </div>

          <div className="form-group">
            <label>Email</label>
            <input type="email" defaultValue={user?.email} readOnly />
          </div>

          <div className="form-group">
            <label>Faculty ID</label>
            <input
              type="text"
              placeholder="Enter your faculty ID"
              value={facultyId}
              onChange={(e) => setFacultyId(e.target.value)}
              disabled={isEditing}
            />
          </div>

          <div className="form-group">
            <label>Department</label>
            <select value={department} onChange={(e) => setDepartment(e.target.value)}>
              <option value="">Select Department</option>
              <option value="CSE">Computer Science & Engineering</option>
              <option value="ECE">Electronics & Communication Engineering</option>
              <option value="MECH">Mechanical Engineering</option>
              <option value="CIVIL">Civil Engineering</option>
              <option value="EEE">Electrical & Electronics Engineering</option>
            </select>
          </div>

          <div className="form-group">
            <label>Specialization</label>
            <input
              type="text"
              placeholder="e.g., Data Structures, Web Development"
              value={specialization}
              onChange={(e) => setSpecialization(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label>Section-Subject Pairs</label>
            <p className="form-hint">
              Create pairs like "A-DS" (Section A - Data Structures), "A-AI" (Section A - AI), etc.
            </p>

            <div className="pair-selector">
              <select
                value={newSection}
                onChange={(e) => setNewSection(e.target.value)}
                className="pair-select"
              >
                <option value="">Select Section</option>
                {sections.map((s) => (
                  <option key={s} value={s}>Section {s}</option>
                ))}
              </select>

              <span className="pair-separator">-</span>

              <select
                value={newSubject}
                onChange={(e) => setNewSubject(e.target.value)}
                className="pair-select"
              >
                <option value="">Select Subject</option>
                {subjects.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>

              <button type="button" className="add-pair-btn" onClick={addPair}>
                + Add
              </button>
            </div>

            {pairs.length > 0 && (
              <div className="pairs-list">
                {pairs.map((pair, index) => (
                  <div key={index} className="pair-tag">
                    <span>Section {pair.section} - {pair.subject}</span>
                    <button
                      type="button"
                      className="remove-pair-btn"
                      onClick={() => removePair(index)}
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="form-group">
            <label>Phone</label>
            <input
              type="tel"
              placeholder="Enter your phone number"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label>Office</label>
            <input
              type="text"
              placeholder="Enter your office location"
              value={office}
              onChange={(e) => setOffice(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label>Address</label>
            <input
              type="text"
              placeholder="Enter your address"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label>Photo</label>
            <div className="photo-section">
              {photo ? (
                <div className="photo-display">
                  <img src={photo} alt="Faculty Photo" />
                  <button type="button" className="remove-photo-btn" onClick={handleRemovePhoto}>
                    Remove Photo
                  </button>
                </div>
              ) : (
                <div className="photo-buttons">
                  <button type="button" className="photo-btn upload-btn" onClick={handleUploadClick}>
                    📤 Upload Photo
                  </button>
                  <button type="button" className="photo-btn camera-btn" onClick={handleCameraClick}>
                    📷 Take Photo
                  </button>
                </div>
              )}
            </div>
            <input ref={cameraInputRef} type="file" accept="image/*" capture="environment" onChange={handlePhotoCapture} style={{ display: 'none' }} />
            <input ref={fileInputRef}   type="file" accept="image/*" onChange={handlePhotoCapture} style={{ display: 'none' }} />
          </div>

          <div style={{ display: 'flex', gap: 10 }}>
            <button type="submit" className="submit-btn" disabled={submitting}>
              {submitting
                ? isEditing ? 'Saving...' : 'Registering...'
                : isEditing ? 'Save Changes' : 'Register'}
            </button>
            {isEditing && (
              <button
                type="button"
                className="edit-btn"
                onClick={() => { setIsEditing(false); setMessage(null); }}
              >
                Cancel
              </button>
            )}
          </div>
        </form>

        {message && (
          <p style={{
            marginTop: 12,
            fontSize: 14,
            fontWeight: 600,
            color: isError ? '#ef4444' : '#10b981',
          }}>
            {isError ? '❌' : '✅'} {message}
          </p>
        )}
      </div>
    </div>
  );
}