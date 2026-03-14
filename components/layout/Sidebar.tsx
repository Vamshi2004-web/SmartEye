'use client';

import { useState } from 'react';
import { Menu, X } from 'lucide-react';

interface MenuItem {
  id: string;
  label: string;
  icon: string;
}

interface SidebarProps {
  user: any;
  role: 'student' | 'faculty';
  menuItems: MenuItem[];
  currentPage: string;
  onNavigate: (page: string) => void;
  onLogout: () => void;
}

export default function Sidebar({
  user,
  role,
  menuItems,
  currentPage,
  onNavigate,
  onLogout,
}: SidebarProps) {
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  const getRollNumber = () => {
    // Debug: Log user data to see what's available
    console.log('Sidebar user data:', user);
    console.log('Sidebar role:', role);
    
    if (role === 'student') {
      // Check various possible paths for roll number
      const rollNo = user?.student?.roll_no || user?.roll_no || user?.rollNo || 'Not registered';
      console.log('Student roll number:', rollNo);
      return rollNo;
    } else {
      // Check various possible paths for faculty ID
      const facultyId = user?.faculty?.faculty_id || user?.facultyId || user?.faculty_id || 'Not registered';
      console.log('Faculty ID:', facultyId);
      return facultyId;
    }
  };

  return (
    <>
      <button 
        className="mobile-menu-btn"
        onClick={() => setIsMobileOpen(!isMobileOpen)}
      >
        {isMobileOpen ? <X size={24} /> : <Menu size={24} />}
      </button>

      <aside className={`sidebar ${isMobileOpen ? 'mobile-open' : ''}`}>
        <div className="sidebar-header">
          <h2>UniPortal</h2>
          <button 
            className="close-mobile"
            onClick={() => setIsMobileOpen(false)}
          >
            <X size={20} />
          </button>
        </div>

        <div className="user-info">
          <div className="user-avatar">
            {user?.name?.charAt(0).toUpperCase() || 'U'}
          </div>
          <div className="user-details">
            <p className="user-name">{user?.name || 'User'}</p>
            <p className="user-roll">Roll: {getRollNumber()}</p>
            <p className="user-role">{role === 'student' ? 'Student' : 'Faculty'}</p>
          </div>
        </div>

        <nav className="nav-menu">
          <div className="nav-section">
            <h3 className="nav-title">Main</h3>
            {menuItems.map((item) => (
              <button
                key={item.id}
                className={`nav-item ${currentPage === item.id ? 'active' : ''}`}
                onClick={() => {
                  onNavigate(item.id);
                  setIsMobileOpen(false);
                }}
              >
                <span className="nav-icon">{item.icon}</span>
                <span className="nav-label">{item.label}</span>
              </button>
            ))}
          </div>
        </nav>

        <button className="logout-btn" onClick={onLogout}>
          🚪 Logout
        </button>
      </aside>

      {isMobileOpen && (
        <div 
          className="sidebar-overlay"
          onClick={() => setIsMobileOpen(false)}
        />
      )}
    </>
  );
}
