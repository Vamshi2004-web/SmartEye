'use client';

import { useState, useEffect } from 'react';
import '../../pages.css';

interface StudentAnnouncementsProps {
  user: any;
}

export default function StudentAnnouncements({ user }: StudentAnnouncementsProps) {
  const [announcements, setAnnouncements] = useState<any[]>([]);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch('/api/announcements');
        const data = await res.json();
        if (data.success) setAnnouncements(data.announcements || []);
      } catch (err) {
        console.error('failed to load announcements', err);
      }
    }
    load();
  }, []);


  return (
    <div className="page-container">
      <h1 className="page-title">Announcements</h1>

      <div className="announcements-container">
        {announcements.map((announcement) => (
          <div key={announcement.id} className="announcement-card">
            <div className="announcement-header">
              <h3>{announcement.title}</h3>
              <span className={`category-badge ${announcement.category.toLowerCase()}`}>
                {announcement.category}
              </span>
            </div>
            <p className="announcement-description">{announcement.description}</p>
            <div className="announcement-footer">
              <span className="faculty-info">📌 {announcement.faculty}</span>
              <span className="date-info">📅 {new Date(announcement.date).toLocaleDateString()}</span>
            </div>
          </div>
        ))}
      </div>

      {announcements.length === 0 && (
        <div className="empty-state">
          <p>No announcements yet</p>
        </div>
      )}
    </div>
  );
}
