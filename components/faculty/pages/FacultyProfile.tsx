'use client';

import { useState, useEffect } from 'react';
import '../../pages.css';

interface FacultyProfileProps {
  user: any;
}

interface SectionSubjectPair {
  section: string;
  subject: string;
}

// ── Same constants as FacultyRegistration ──────────────────────────────────
const sections = ['A', 'B', 'C', 'D'];
const subjects  = ['DS', 'WD', 'DB', 'AI', 'CN', 'ML', 'OS', 'SE', 'COA', 'DM'];

export default function FacultyProfile({ user }: FacultyProfileProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving]       = useState(false);

  const [profileData, setProfileData] = useState({
    name:           user?.name  || '',
    email:          user?.email || '',
    facultyId:      '',
    department:     '',
    phone:          '',
    office:         '',
    specialization: '',
    address:        '',
  });

  // ── Pair state — EXACT same as FacultyRegistration ──
  const [pairs, setPairs]           = useState<SectionSubjectPair[]>([]);
  const [newSection, setNewSection] = useState('');
  const [newSubject, setNewSubject] = useState('');
  const [message, setMessage]       = useState<string | null>(null);
  const [isError, setIsError]       = useState(false);

  // ── Load profile ────────────────────────────────────────────────────────────
  useEffect(() => {
    async function load() {
      if (!user?.email) return;
      try {
        const resp = await fetch(`/api/user?email=${encodeURIComponent(user.email)}`);
        const data = await resp.json();
        if (data.success && data.user) {
          const u = data.user;
          const f = u.faculty || {};

          let loadedPairs: SectionSubjectPair[] = [];
          if (Array.isArray(u.facultySubjects) && u.facultySubjects.length > 0) {
            loadedPairs = u.facultySubjects;
          } else if (f.sectionsubject) {
            try {
              const parsed = JSON.parse(f.sectionsubject);
              if (Array.isArray(parsed)) loadedPairs = parsed;
            } catch { /* ignore */ }
          }

          setProfileData({
            name:           u.name           || '',
            email:          u.email          || '',
            facultyId:      f.faculty_id     || '',
            department:     f.department     || '',
            phone:          f.phone          || '',
            office:         f.office         || '',
            specialization: f.specialization || '',
            address:        f.address        || '',
          });
          setPairs(loadedPairs);
        }
      } catch (err) {
        console.error('Error loading profile:', err);
      }
    }
    load();
  }, [user?.email]);

  // ── Field change handler ────────────────────────────────────────────────────
  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setProfileData({ ...profileData, [e.target.name]: e.target.value });
  };

  // ── Pair management — EXACT same logic as FacultyRegistration ───────────────
  const addPair = () => {
    if (!newSection || !newSubject) {
      setMessage('Please select both section and subject');
      setIsError(true);
      return;
    }

    const pairKey = `${newSection}-${newSubject}`;
    const exists  = pairs.some((p) => `${p.section}-${p.subject}` === pairKey);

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

  const removePair = (index: number) => {
    setPairs(pairs.filter((_, i) => i !== index));
  };

  // ── Cancel — restore from API ───────────────────────────────────────────────
  const handleCancel = async () => {
    setIsEditing(false);
    setMessage(null);
    setIsError(false);
    setNewSection('');
    setNewSubject('');
    try {
      const resp = await fetch(`/api/user?email=${encodeURIComponent(user.email)}`);
      const data = await resp.json();
      if (data.success && data.user) {
        const u = data.user;
        const f = u.faculty || {};
        let loadedPairs: SectionSubjectPair[] = [];
        if (Array.isArray(u.facultySubjects) && u.facultySubjects.length > 0) {
          loadedPairs = u.facultySubjects;
        } else if (f.sectionsubject) {
          try {
            const parsed = JSON.parse(f.sectionsubject);
            if (Array.isArray(parsed)) loadedPairs = parsed;
          } catch { /* ignore */ }
        }
        setProfileData({
          name:           u.name           || '',
          email:          u.email          || '',
          facultyId:      f.faculty_id     || '',
          department:     f.department     || '',
          phone:          f.phone          || '',
          office:         f.office         || '',
          specialization: f.specialization || '',
          address:        f.address        || '',
        });
        setPairs(loadedPairs);
      }
    } catch { /* keep current state on error */ }
  };

  // ── Save handler ────────────────────────────────────────────────────────────
  const handleSave = async () => {
    setMessage(null);
    setIsError(false);
    setSaving(true);

    try {
      const res = await fetch('/api/user', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: user.email,
          name:  profileData.name,
          faculty: {
            full_name:      profileData.name,
            faculty_id:     profileData.facultyId,
            department:     profileData.department,
            specialization: profileData.specialization,
            sectionsubject: JSON.stringify(pairs),
            phone:          profileData.phone,
            address:        profileData.address,
            office:         profileData.office,
          },
        }),
      });
      const data = await res.json();
      if (data.success) {
        setIsEditing(false);
        setNewSection('');
        setNewSubject('');
        setMessage('Profile saved successfully');
        setIsError(false);
        window.dispatchEvent(new CustomEvent('userDataUpdated', { detail: { email: user.email } }));
      } else {
        setMessage(data.message || 'Failed to save changes');
        setIsError(true);
      }
    } catch (err) {
      console.error('Error saving profile:', err);
      setMessage('Unable to reach server');
      setIsError(true);
    } finally {
      setSaving(false);
    }
  };

  // ── Render ──────────────────────────────────────────────────────────────────
  return (
    <div className="page-container">
      <h1 className="page-title">Profile</h1>

      <div className="card">
        <div className="profile-header">
          <div className="profile-avatar">
            {profileData.name.charAt(0).toUpperCase()}
          </div>
          <div className="profile-info">
            <h2>{profileData.name}</h2>
            <p>{profileData.email}</p>
          </div>
          <button
            className="edit-btn"
            onClick={() => isEditing ? handleCancel() : setIsEditing(true)}
          >
            {isEditing ? 'Cancel' : 'Edit Profile'}
          </button>
        </div>

        <form className="form-container" onSubmit={(e) => e.preventDefault()}>

          <div className="form-row">
            <div className="form-group">
              <label>Full Name</label>
              <input
                type="text"
                name="name"
                value={profileData.name}
                onChange={handleChange}
                disabled={!isEditing}
              />
            </div>
            <div className="form-group">
              <label>Faculty ID</label>
              <input
                type="text"
                name="facultyId"
                value={profileData.facultyId}
                onChange={handleChange}
                disabled={!isEditing}
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Email</label>
              <input type="email" name="email" value={profileData.email} disabled />
            </div>
            <div className="form-group">
              <label>Phone</label>
              <input
                type="tel"
                name="phone"
                value={profileData.phone}
                onChange={handleChange}
                disabled={!isEditing}
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Department</label>
              <select
                name="department"
                value={profileData.department}
                onChange={handleChange}
                disabled={!isEditing}
              >
                <option value="">Select Department</option>
                <option value="CSE">Computer Science & Engineering</option>
                <option value="ECE">Electronics & Communication Engineering</option>
                <option value="MECH">Mechanical Engineering</option>
                <option value="CIVIL">Civil Engineering</option>
                <option value="EEE">Electrical & Electronics Engineering</option>
              </select>
            </div>
            <div className="form-group">
              <label>Office</label>
              <input
                type="text"
                name="office"
                value={profileData.office}
                onChange={handleChange}
                disabled={!isEditing}
              />
            </div>
          </div>

          <div className="form-group">
            <label>Specialization</label>
            <input
              type="text"
              name="specialization"
              value={profileData.specialization}
              onChange={handleChange}
              disabled={!isEditing}
            />
          </div>

          {/* ── Section-Subject Pairs — EXACT same UI as FacultyRegistration ── */}
          <div className="form-group">
            <label>Section-Subject Pairs</label>
            <p className="form-hint">
              Create pairs like "A-DS" (Section A - Data Structures), "A-AI" (Section A - AI), etc.
            </p>

            {/* Add pair selector — only in edit mode */}
            {isEditing && (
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
            )}

            {/* Pairs list — same markup as FacultyRegistration */}
            {pairs.length > 0 && (
              <div className="pairs-list">
                {pairs.map((pair, index) => (
                  <div key={index} className="pair-tag">
                    <span>Section {pair.section} - {pair.subject}</span>
                    {isEditing && (
                      <button
                        type="button"
                        className="remove-pair-btn"
                        onClick={() => removePair(index)}
                      >
                        ×
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}

            {pairs.length === 0 && (
              <p className="no-assignments">No section-subject assignments</p>
            )}
          </div>

          <div className="form-group">
            <label>Address</label>
            <input
              type="text"
              name="address"
              value={profileData.address}
              onChange={handleChange}
              disabled={!isEditing}
            />
          </div>

          {isEditing && (
            <button
              type="button"
              className="submit-btn"
              onClick={handleSave}
              disabled={saving}
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          )}
        </form>

        {/* Message — same style as FacultyRegistration */}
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