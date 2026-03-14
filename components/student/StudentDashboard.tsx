'use client';

import { useState, useEffect } from 'react';
import Sidebar from '@/components/layout/Sidebar';
import StudentHome from './pages/StudentHome';
import StudentAnnouncements from './pages/StudentAnnouncements';
import StudentReports from './pages/StudentReports';
import StudentRegistration from './pages/StudentRegistration';
import StudentProfile from './pages/StudentProfile';
import StudentSettings from './pages/StudentSettings';
import '../layout.css';

interface StudentDashboardProps {
  user: any;
  onLogout: () => void;
}

export default function StudentDashboard({ user, onLogout }: StudentDashboardProps) {
  const [currentPage, setCurrentPage] = useState('dashboard');
  const [currentUser, setCurrentUser] = useState(user);

  // Keep currentUser in sync with user prop
  useEffect(() => {
    setCurrentUser(user);
  }, [user]);
   
  // Listen for user data updates (e.g., after registration)
  useEffect(() => {
    const handleUserDataUpdated = async (e: Event) => {
      const customEvent = e as CustomEvent;
      const email = customEvent.detail?.email || user?.email;
      if (email) {
        console.log('StudentDashboard: Refreshing user data for', email);
        try {
          const resp = await fetch(`/api/user?email=${encodeURIComponent(email)}`);
          const data = await resp.json();
          console.log('StudentDashboard: Refreshed data:', data);
          if (data.success && data.user) {
            setCurrentUser(data.user);
          }
        } catch (error) {
          console.error('Error refreshing user data:', error);
        }
      }
    };

    window.addEventListener('userDataUpdated', handleUserDataUpdated);
    return () => {
      window.removeEventListener('userDataUpdated', handleUserDataUpdated);
    };
  }, [user?.email]);

  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: '📊' },
    { id: 'announcements', label: 'Announcements', icon: '📢' },
    { id: 'reports', label: 'Reports', icon: '📈' },
    { id: 'registration', label: 'Registration', icon: '📝' },
    { id: 'profile', label: 'Profile', icon: '👤' },
    { id: 'settings', label: 'Settings', icon: '⚙️' },
  ];

  const renderPage = () => {
    switch (currentPage) {
      case 'dashboard':
        return <StudentHome user={currentUser} />;
      case 'announcements':
        return <StudentAnnouncements user={currentUser} />;
      case 'reports':
        return <StudentReports user={currentUser} />;
      case 'registration':
        return <StudentRegistration user={currentUser} />;
      case 'profile':
        return <StudentProfile user={currentUser} />;
      case 'settings':
        return <StudentSettings user={currentUser} />;
      default:
        return <StudentHome user={currentUser} />;
    }
  };

  return (
    <div className="dashboard-container">
      <Sidebar 
        user={currentUser}
        role="student"
        menuItems={menuItems}
        currentPage={currentPage}
        onNavigate={setCurrentPage}
        onLogout={onLogout}
      />
      <main className="main-content">
        {renderPage()}
      </main>
    </div>
  );
}
