'use client';

import { useState, useEffect } from 'react';
import '../../pages.css';

interface StudentProfileProps {
  user: any;
}

export default function StudentProfile({ user }: StudentProfileProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [profileData, setProfileData] = useState({
    name: user?.name || '',
    email: user?.email || '',
    rollNumber: '',
    section: '',
    branch: '',
    phone: '',
    address: '',
  });

  // load details from server
  useEffect(() => {
    async function load() {
      if (user?.email) {
        const resp = await fetch(`/api/user?email=${encodeURIComponent(user.email)}`);
        const data = await resp.json();
        if (data.success && data.user) {
          const u = data.user;
          let roll = '';
          let sec = '';
          let br = '';
          let ph = '';
          let addr = '';
          if (u.student) {
            roll = u.student.roll_no || '';
            sec = u.student.section || '';
            br = u.student.branch || '';
            ph = u.student.phone || '';
            addr = u.student.address || '';
          }
          setProfileData(prev => ({
            ...prev,
            name: u.name,
            email: u.email,
            rollNumber: roll,
            section: sec,
            branch: br,
            phone: ph,
            address: addr,
          }));
        }
      }
    }
    load();
  }, [user]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setProfileData({
      ...profileData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSave = async () => {
    try {
      const res = await fetch('/api/user', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: user.email,
          name: profileData.name,
          student: {
            full_name: profileData.name,
            roll_no: profileData.rollNumber,
            section: profileData.section,
            branch: profileData.branch,
            phone: profileData.phone,
            address: profileData.address,
          },
        }),
      });
      const data = await res.json();
      if (data.success) {
        setIsEditing(false);
        // Dispatch event to refresh data
        window.dispatchEvent(new CustomEvent('userDataUpdated', { detail: { email: user.email } }));
      } else {
        alert('Failed to save changes');
      }
    } catch (err) {
      console.error('Error saving profile:', err);
      alert('Error saving profile');
    }
  };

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
            onClick={() => setIsEditing(!isEditing)}
          >
            {isEditing ? 'Cancel' : 'Edit Profile'}
          </button>
        </div>

        <form className="form-container">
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
              <label>Roll Number</label>
              <input 
                type="text" 
                name="rollNumber"
                value={profileData.rollNumber}
                onChange={handleChange}
                disabled={!isEditing}
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Email</label>
              <input 
                type="email" 
                name="email"
                value={profileData.email}
                onChange={handleChange}
                disabled={true}
              />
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
              <label>Section</label>
              <select 
                name="section"
                value={profileData.section}
                onChange={handleChange}
                disabled={!isEditing}
              >
                <option value="A">Section A</option>
                <option value="B">Section B</option>
<option value="C">Section C</option>
                <option value="D">Section D</option>
              </select>
            </div>
            <div className="form-group">
              <label>Branch</label>
              <select 
                name="branch"
                value={profileData.branch}
                onChange={handleChange}
                disabled={!isEditing}
              >
                <option value="CSE">Computer Science</option>
                <option value="ECE">Electronics & Communication</option>
                <option value="MECH">Mechanical Engineering</option>
                <option value="CIVIL">Civil Engineering</option>
                <option value="EEE">Electric & Electronic Engineering</option>
              </select>
            </div>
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
            <button type="button" className="submit-btn" onClick={handleSave}>
              Save Changes
            </button>
          )}
        </form>
      </div>
    </div>
  );
}
