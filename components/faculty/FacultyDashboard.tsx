'use client';

import { useState, useEffect, useCallback } from 'react';
import Sidebar from '@/components/layout/Sidebar';
import FacultyHome from './pages/FacultyHome';
import FacultyAnnouncements from './pages/FacultyAnnouncements';
import FacultyReports from './pages/FacultyReports';
import FacultyRegistration from './pages/FacultyRegistration';
import FacultyProfile from './pages/FacultyProfile';
import FacultySettings from './pages/FacultySettings';
import FacultyAttendance from './pages/FacultyAttendance';
import '../layout.css';

interface User {
  email: string;
  name?: string;
  role?: 'faculty' | 'admin' | 'student';
  id?: string;
}

interface FacultyDashboardProps {
  user: User;
  onLogout: () => void;
}

interface MenuItem {
  id: string;
  label: string;
  icon: string;
}

const MENU_ITEMS: MenuItem[] = [
  { id: 'dashboard',     label: 'Dashboard',    icon: '📊' },
  { id: 'announcements', label: 'Announcements', icon: '📢' },
  { id: 'attendance',    label: 'Attendance',    icon: '📸' },
  { id: 'reports',       label: 'Reports',       icon: '📈' },
  { id: 'registration',  label: 'Registration',  icon: '📝' },
  { id: 'profile',       label: 'Profile',       icon: '👤' },
  { id: 'settings',      label: 'Settings',      icon: '⚙️' },
];

type PageId = typeof MENU_ITEMS[number]['id'];

const PAGE_MAP: Record<PageId, React.ComponentType<{ user: User }>> = {
  dashboard:     FacultyHome,
  announcements: FacultyAnnouncements,
  attendance:    FacultyAttendance,
  reports:       FacultyReports,
  registration:  FacultyRegistration,
  profile:       FacultyProfile,
  settings:      FacultySettings,
};

export default function FacultyDashboard({ user, onLogout }: FacultyDashboardProps) {
  const [currentPage, setCurrentPage] = useState<PageId>('dashboard');
  const [refreshedUser, setRefreshedUser] = useState<User | null>(null);

  // Prefer refreshed data, fall back to prop
  const currentUser = refreshedUser ?? user;

  const refreshUserData = useCallback(async (email: string) => {
    try {
      const resp = await fetch(`/api/user?email=${encodeURIComponent(email)}`);
      if (!resp.ok) throw new Error(`HTTP error: ${resp.status}`);
      const data = await resp.json();
      if (data.success && data.user) setRefreshedUser(data.user);
    } catch (error) {
      console.error('Error refreshing user data:', error);
    }
  }, []);

  useEffect(() => {
    const handleUserDataUpdated = (e: Event) => {
      const email = (e as CustomEvent<{ email?: string }>).detail?.email ?? user?.email;
      if (email) refreshUserData(email);
    };
    window.addEventListener('userDataUpdated', handleUserDataUpdated);
    return () => window.removeEventListener('userDataUpdated', handleUserDataUpdated);
  }, [user?.email, refreshUserData]);

  const PageComponent = PAGE_MAP[currentPage] ?? FacultyHome;

  return (
    <div className="dashboard-container">
      <Sidebar
        user={currentUser}
        role="faculty"
        menuItems={MENU_ITEMS}
        currentPage={currentPage}
        onNavigate={(page) => setCurrentPage(page as PageId)}
        onLogout={onLogout}
      />
      <main className="main-content">
        <PageComponent user={currentUser} />
      </main>
    </div>
  );
}