'use client';

import { useState } from 'react';
import '../../pages.css';

interface StudentSettingsProps {
  user: any;
}

export default function StudentSettings({ user }: StudentSettingsProps) {
  const [settings, setSettings] = useState({
    emailNotifications: true,
    pushNotifications: false,
    darkMode: false,
    dataCollection: true,
    announcements: true,
    assignments: true,
    attendance: true,
  });

  const handleToggle = (key: keyof typeof settings) => {
    setSettings({
      ...settings,
      [key]: !settings[key],
    });
  };

  return (
    <div className="page-container">
      <h1 className="page-title">Settings</h1>

      <div className="card">
        <h3>Notification Preferences</h3>
        <div className="settings-group">
          <div className="settings-item">
            <div className="settings-label">
              <h4>Email Notifications</h4>
              <p>Receive updates via email</p>
            </div>
            <label className="toggle">
              <input 
                type="checkbox"
                checked={settings.emailNotifications}
                onChange={() => handleToggle('emailNotifications')}
              />
              <span className="toggle-slider"></span>
            </label>
          </div>

          <div className="settings-item">
            <div className="settings-label">
              <h4>Push Notifications</h4>
              <p>Receive browser notifications</p>
            </div>
            <label className="toggle">
              <input 
                type="checkbox"
                checked={settings.pushNotifications}
                onChange={() => handleToggle('pushNotifications')}
              />
              <span className="toggle-slider"></span>
            </label>
          </div>

          <div className="settings-item">
            <div className="settings-label">
              <h4>Announcements</h4>
              <p>Get notified about announcements</p>
            </div>
            <label className="toggle">
              <input 
                type="checkbox"
                checked={settings.announcements}
                onChange={() => handleToggle('announcements')}
              />
              <span className="toggle-slider"></span>
            </label>
          </div>

          <div className="settings-item">
            <div className="settings-label">
              <h4>Assignments</h4>
              <p>Get notified about new assignments</p>
            </div>
            <label className="toggle">
              <input 
                type="checkbox"
                checked={settings.assignments}
                onChange={() => handleToggle('assignments')}
              />
              <span className="toggle-slider"></span>
            </label>
          </div>

          <div className="settings-item">
            <div className="settings-label">
              <h4>Attendance Alerts</h4>
              <p>Get notified about low attendance</p>
            </div>
            <label className="toggle">
              <input 
                type="checkbox"
                checked={settings.attendance}
                onChange={() => handleToggle('attendance')}
              />
              <span className="toggle-slider"></span>
            </label>
          </div>
        </div>
      </div>

      <div className="card">
        <h3>Preferences</h3>
        <div className="settings-group">
          <div className="settings-item">
            <div className="settings-label">
              <h4>Dark Mode</h4>
              <p>Use dark theme for the portal</p>
            </div>
            <label className="toggle">
              <input 
                type="checkbox"
                checked={settings.darkMode}
                onChange={() => handleToggle('darkMode')}
              />
              <span className="toggle-slider"></span>
            </label>
          </div>

          <div className="settings-item">
            <div className="settings-label">
              <h4>Data Collection</h4>
              <p>Allow us to collect usage data</p>
            </div>
            <label className="toggle">
              <input 
                type="checkbox"
                checked={settings.dataCollection}
                onChange={() => handleToggle('dataCollection')}
              />
              <span className="toggle-slider"></span>
            </label>
          </div>
        </div>
      </div>

      <div className="card danger-zone">
        <h3>Danger Zone</h3>
        <button className="danger-btn">
          🗑️ Delete Account
        </button>
      </div>
    </div>
  );
}
