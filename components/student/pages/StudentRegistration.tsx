'use client';

import { useState, useEffect, useRef } from 'react';
import '../../pages.css';

interface StudentRegistrationProps {
  user: any;
}

export default function StudentRegistration({ user }: StudentRegistrationProps) {
  const [rollNo, setRollNo]     = useState('');
  const [section, setSection]   = useState('');
  const [branch, setBranch]     = useState('');
  const [phone, setPhone]       = useState('');
  const [address, setAddress]   = useState('');
  const [message, setMessage]   = useState<string | null>(null);
  const [isError, setIsError]   = useState(false);
  const [loading, setLoading]   = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // Registration state
  const [isRegistered, setIsRegistered]       = useState(false);
  const [existingStudent, setExistingStudent] = useState<any>(null);
  const [isEditing, setIsEditing]             = useState(false);

  const fileInputRef   = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const [photo, setPhoto] = useState<string | null>(null);

  // ── Check registration status on mount ──────────────────────────────────────
  useEffect(() => {
    const checkRegistration = async () => {
      if (!user?.email) {
        setLoading(false);
        return;
      }

      try {
        const res = await fetch(
          `/api/register-student?email=${encodeURIComponent(user.email)}`
        );
        const data = await res.json();

        if (data.success && data.registered && data.student) {
          setIsRegistered(true);
          setExistingStudent(data.student);
          // Pre-fill form fields with existing data for editing
          setRollNo(data.student.roll_no   || '');
          setSection(data.student.section  || '');
          setBranch(data.student.branch    || '');
          setPhone(data.student.phone      || '');
          setAddress(data.student.address  || '');
        }
      } catch (err) {
        console.error('Error checking registration:', err);
      } finally {
        setLoading(false);
      }
    };

    checkRegistration();
  }, [user?.email]);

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

    if (!rollNo.trim()) {
      setMessage('Roll number is required');
      setIsError(true);
      return;
    }
    if (!user?.email) {
      setMessage('User email is missing. Please log in again.');
      setIsError(true);
      return;
    }

    setSubmitting(true);

    try {
      // If already registered — use PUT to update profile
      if (isRegistered && isEditing) {
        const res = await fetch('/api/register-student', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email:     user.email,
            full_name: user.name || '',
            section,
            branch,
            phone,
            address,
          }),
        });
        const data = await res.json();
        if (data.success) {
          setMessage('Profile updated successfully');
          setIsError(false);
          setIsEditing(false);
          // Refresh existing student data
          setExistingStudent((prev: any) => ({ ...prev, section, branch, phone, address }));
          window.dispatchEvent(new CustomEvent('userDataUpdated', { detail: { email: user.email } }));
        } else {
          setMessage(data.message || 'Update failed');
          setIsError(true);
        }
        return;
      }

      // New registration — POST
      const res = await fetch('/api/register-student', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          roll_no:   rollNo,
          full_name: user.name || '',
          email:     user.email,
          section,
          branch,
          phone,
          address,
        }),
      });
      const data = await res.json();

      if (data.success) {
        setMessage('Registration saved successfully');
        setIsError(false);
        setIsRegistered(true);
        setExistingStudent({ roll_no: rollNo, section, branch, phone, address });
        window.dispatchEvent(new CustomEvent('userDataUpdated', { detail: { email: user.email } }));
      } else if (data.alreadyRegistered) {
        // Server says already registered — update local state to show registered UI
        setMessage(data.message);
        setIsError(true);
        setIsRegistered(true);
        // Re-fetch to get the existing student data
        const check = await fetch(`/api/register-student?email=${encodeURIComponent(user.email)}`);
        const checkData = await check.json();
        if (checkData.student) setExistingStudent(checkData.student);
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
    return (
      <div className="page-container">
        <h1 className="page-title">Registration</h1>

        <div className="card">
          {/* Already registered banner */}
          <div
            style={{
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
            }}
          >
            ✅ You are already registered
          </div>

          <h3>Your Profile</h3>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 12 }}>
            {[
              { label: 'Full Name',    value: existingStudent?.full_name || user?.name || '—' },
              { label: 'Email',        value: existingStudent?.email     || user?.email || '—' },
              { label: 'Roll Number',  value: existingStudent?.roll_no   || '—' },
              { label: 'Section',      value: existingStudent?.section   || '—' },
              { label: 'Branch',       value: existingStudent?.branch    || '—' },
              { label: 'Phone',        value: existingStudent?.phone     || '—' },
              { label: 'Address',      value: existingStudent?.address   || '—' },
            ].map(({ label, value }) => (
              <div
                key={label}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  padding: '10px 0',
                  borderBottom: '1px solid #f0f0f0',
                  fontSize: 14,
                }}
              >
                <span style={{ color: '#666', fontWeight: 600 }}>{label}</span>
                <span style={{ color: '#1a1a1a' }}>{value}</span>
              </div>
            ))}
          </div>

          <button
            className="edit-btn"
            style={{ marginTop: 20 }}
            onClick={() => {
              setIsEditing(true);
              setMessage(null);
            }}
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
        <h3>{isEditing ? 'Edit Profile' : 'Student Registration'}</h3>

        {isEditing && (
          <div
            style={{
              background: 'rgba(79, 70, 229, 0.06)',
              border: '1px solid rgba(79, 70, 229, 0.2)',
              borderRadius: 8,
              padding: '10px 14px',
              marginBottom: 16,
              fontSize: 13,
              color: '#4f46e5',
            }}
          >
            ℹ️ Roll number cannot be changed. Contact admin if needed.
          </div>
        )}

        <form className="form-container" onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Full Name</label>
            <input
              type="text"
              placeholder="Enter your full name"
              defaultValue={user?.name}
              disabled
            />
          </div>

          <div className="form-group">
            <label>Email</label>
            <input
              type="email"
              placeholder="your.email@mlrit.ac.in"
              defaultValue={user?.email}
              readOnly
            />
          </div>

          <div className="form-group">
            <label>Roll Number</label>
            <input
              type="text"
              placeholder="Enter your roll number"
              value={rollNo}
              onChange={(e) => setRollNo(e.target.value)}
              disabled={isEditing} // roll_no cannot be changed after registration
            />
          </div>

          <div className="form-group">
            <label>Section</label>
            <select value={section} onChange={(e) => setSection(e.target.value)}>
              <option value="">Select Section</option>
              <option value="A">Section A</option>
              <option value="B">Section B</option>
<option value="C">Section C</option>
              <option value="D">Section D</option>
            </select>
          </div>

          <div className="form-group">
            <label>Branch</label>
            <select value={branch} onChange={(e) => setBranch(e.target.value)}>
              <option value="">Select Branch</option>
              <option value="CSE">Computer Science</option>
              <option value="ECE">Electronics & Communication</option>
              <option value="MECH">Mechanical Engineering</option>
              <option value="CIVIL">Civil Engineering</option>
              <option value="EEE">Electric & Electronic Engineering</option>
            </select>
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
            <label>Address</label>
            <input
              type="text"
              placeholder="Enter your address"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
            />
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
                onClick={() => {
                  setIsEditing(false);
                  setMessage(null);
                }}
              >
                Cancel
              </button>
            )}
          </div>
        </form>

        {message && (
          <p
            style={{
              marginTop: 12,
              fontSize: 14,
              fontWeight: 600,
              color: isError ? '#ef4444' : '#10b981',
            }}
          >
            {isError ? '❌' : '✅'} {message}
          </p>
        )}
      </div>
    </div>
  );
}