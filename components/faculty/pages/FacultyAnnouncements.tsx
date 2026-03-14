'use client';

import { useState, useEffect } from 'react';
import '../../pages.css';

interface FacultyAnnouncementsProps {
  user: any;
}

export default function FacultyAnnouncements({ user }: FacultyAnnouncementsProps) {
  const [announcements, setAnnouncements] = useState<any[]>([]);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch('/api/announcements');
        const data = await res.json();
        if (data.success) setAnnouncements(data.announcements || []);
      } catch (err) {
        console.error('load announcements error', err);
      }
    }
    load();
  }, []);

  const [newAnnouncement, setNewAnnouncement] = useState({
    title: '',
    description: '',
    category: 'Academic',
  });

  const handleAddAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newAnnouncement.title.trim() && newAnnouncement.description.trim()) {
      try {
        const res = await fetch('/api/announcements', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: newAnnouncement.title,
            description: newAnnouncement.description,
            category: newAnnouncement.category,
            faculty: user?.name || '',
          }),
        });
        const data = await res.json();
        if (data.success) {
          // reload
          const list = await fetch('/api/announcements');
          const d = await list.json();
          if (d.success) setAnnouncements(d.announcements || []);
        }
      } catch (err) {
        console.error('add announcement failed', err);
      }

      setNewAnnouncement({ title: '', description: '', category: 'Academic' });
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await fetch(`/api/announcements?id=${id}`, { method: 'DELETE' });
      setAnnouncements(announcements.filter(a => a.id !== id));
    } catch (err) {
      console.error('delete announcement error', err);
    }
  };

  return (
    <div className="page-container">
      <h1 className="page-title">Announcements</h1>

      <div className="card">
        <h3>Create New Announcement</h3>
        <form onSubmit={handleAddAnnouncement} className="form-container">
          <div className="form-group">
            <label>Title</label>
            <input 
              type="text"
              placeholder="Announcement title"
              value={newAnnouncement.title}
              onChange={(e) => setNewAnnouncement({...newAnnouncement, title: e.target.value})}
            />
          </div>

          <div className="form-group">
            <label>Description</label>
            <textarea 
              placeholder="Enter announcement details..."
              rows={4}
              value={newAnnouncement.description}
              onChange={(e) => setNewAnnouncement({...newAnnouncement, description: e.target.value})}
            />
          </div>

          <div className="form-group">
            <label>Category</label>
            <select 
              value={newAnnouncement.category}
              onChange={(e) => setNewAnnouncement({...newAnnouncement, category: e.target.value})}
            >
              <option value="Academic">Academic</option>
              <option value="Notice">Notice</option>
              <option value="Urgent">Urgent</option>
              <option value="Other">Other</option>
            </select>
          </div>

          <button type="submit" className="submit-btn">📢 Post Announcement</button>
        </form>
      </div>

      <div className="announcements-container">
        <h3>All Announcements</h3>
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
              <span className="date-info">📅 {new Date(announcement.date).toLocaleDateString()}</span>
              {announcement.faculty === user?.name && (
                <button 
                  className="delete-btn"
                  onClick={() => handleDelete(announcement.id)}
                >
                  Delete
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
