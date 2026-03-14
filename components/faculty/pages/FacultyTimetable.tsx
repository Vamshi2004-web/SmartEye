'use client';

import { useState, useEffect } from 'react';
import '../../pages.css';

interface FacultyTimetableProps {
  user: any;
}

export default function FacultyTimetable({ user }: FacultyTimetableProps) {
  const [timetable, setTimetable] = useState<any[]>([]);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch('/api/timetable');
        const data = await res.json();
        if (data.success) setTimetable(data.timetable || []);
      } catch (err) {
        console.error('load timetable error', err);
      }
    }
    load();
  }, []);

  const [newClass, setNewClass] = useState({
    day: 'Monday',
    subject: '',
    section: '',
    startTime: '',
    endTime: '',
    room: '',
  });

  const handleAddClass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newClass.subject && newClass.section && newClass.startTime && newClass.endTime) {
      try {
        const res = await fetch('/api/timetable', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(newClass),
        });
        const data = await res.json();
        if (data.success) {
          const list = await fetch('/api/timetable');
          const d = await list.json();
          if (d.success) setTimetable(d.timetable || []);
        }
      } catch (err) {
        console.error('add timetable error', err);
      }
      setNewClass({ day: 'Monday', subject: '', section: '', startTime: '', endTime: '', room: '' });
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await fetch(`/api/timetable?id=${id}`, { method: 'DELETE' });
      setTimetable(timetable.filter(t => t.id !== id));
    } catch (err) {
      console.error('delete timetable error', err);
    }
  };

  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
  const sections = ['Section A', 'Section B', 'Section C'];

  return (
    <div className="page-container">
      <h1 className="page-title">Timetable</h1>

      <div className="card">
        <h3>Add Class</h3>
        <form onSubmit={handleAddClass} className="form-container">
          <div className="form-row">
            <div className="form-group">
              <label>Day</label>
              <select 
                value={newClass.day}
                onChange={(e) => setNewClass({...newClass, day: e.target.value})}
              >
                {days.map(day => (
                  <option key={day} value={day}>{day}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label>Subject</label>
              <input 
                type="text"
                placeholder="Subject name"
                value={newClass.subject}
                onChange={(e) => setNewClass({...newClass, subject: e.target.value})}
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Section</label>
              <select 
                value={newClass.section}
                onChange={(e) => setNewClass({...newClass, section: e.target.value})}
              >
                <option value="">Select Section</option>
                {sections.map(section => (
                  <option key={section} value={section}>{section}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label>Room</label>
              <input 
                type="text"
                placeholder="Room number"
                value={newClass.room}
                onChange={(e) => setNewClass({...newClass, room: e.target.value})}
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Start Time</label>
              <input 
                type="time"
                value={newClass.startTime}
                onChange={(e) => setNewClass({...newClass, startTime: e.target.value})}
              />
            </div>
            <div className="form-group">
              <label>End Time</label>
              <input 
                type="time"
                value={newClass.endTime}
                onChange={(e) => setNewClass({...newClass, endTime: e.target.value})}
              />
            </div>
          </div>

          <button type="submit" className="submit-btn">📅 Add Class</button>
        </form>
      </div>

      <div className="card">
        <h3>Weekly Schedule</h3>
        <div className="table-responsive">
          <table className="attendance-table">
            <thead>
              <tr>
                <th>Day</th>
                <th>Subject</th>
                <th>Section</th>
                <th>Time</th>
                <th>Room</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {timetable.map((cls) => (
                <tr key={cls.id}>
                  <td>{cls.day}</td>
                  <td>{cls.subject}</td>
                  <td>{cls.section}</td>
                  <td>{cls.startTime} - {cls.endTime}</td>
                  <td>{cls.room}</td>
                  <td>
                    <button 
                      className="delete-btn"
                      onClick={() => handleDelete(cls.id)}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
