'use client';

import { useState, useEffect } from 'react';
import AuthScreen from '@/components/auth/AuthScreen';
import StudentDashboard from '@/components/student/StudentDashboard';
import FacultyDashboard from '@/components/faculty/FacultyDashboard';

export default function Home() {
  const [authState, setAuthState] = useState<'login' | 'authenticated' | null>(null);
  const [userRole, setUserRole] = useState<'student' | 'faculty' | null>(null);
  const [userData, setUserData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // Function to refresh user data from the server
  const refreshUserData = async (email: string) => {
    try {
      const resp = await fetch(`/api/user?email=${encodeURIComponent(email)}`);
      const data = await resp.json();
      console.log('Refreshed user data:', data);
      if (data.success && data.user) {
        setUserData(data.user);
        // Store complete user data with nested student/faculty data
        localStorage.setItem('userAuth', JSON.stringify({ ...data.user, role: userRole }));
      }
    } catch (error) {
      console.error('Error refreshing user data:', error);
    }
  };

  useEffect(() => {
    // Check if user is already logged in
    try {
      const savedAuth = localStorage.getItem('userAuth');
      if (savedAuth) {
        const auth = JSON.parse(savedAuth);
        setAuthState('authenticated');
        setUserRole(auth.role);
        setUserData(auth);
      } else {
        setAuthState('login');
      }
    } catch (error) {
      console.error('Error reading localStorage:', error);
      localStorage.removeItem('userAuth');
      setAuthState('login');
    }

    // Listen for user data updates (e.g., after registration)
    const handleUserDataUpdated = (e: CustomEvent) => {
      if (e.detail?.email) {
        refreshUserData(e.detail.email);
      }
    };

    window.addEventListener('userDataUpdated', handleUserDataUpdated as EventListener);
    
    // Set loading to false after initial check
    setLoading(false);
    
    return () => {
      window.removeEventListener('userDataUpdated', handleUserDataUpdated as EventListener);
    };
  }, []);

  const handleLogin = (role: 'student' | 'faculty', user: any) => {
    setUserRole(role);
    setUserData(user);
    setAuthState('authenticated');
    localStorage.setItem('userAuth', JSON.stringify({ ...user, role }));
  };

  const handleLogout = () => {
    setAuthState('login');
    setUserRole(null);
    setUserData(null);
    localStorage.removeItem('userAuth');
  };

  // Show loading while checking auth state
  if (loading) {
    return (
      <div style={{ 
        minHeight: '100vh', 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'center',
        background: 'linear-gradient(135deg, #1a1a1a 0%, #2d2d2d 100%)',
        color: 'white'
      }}>
        Loading...
      </div>
    );
  }

  if (authState === 'login') {
    return <AuthScreen onLogin={handleLogin} />;
  }

  if (authState === 'authenticated' && userRole === 'student') {
    return <StudentDashboard user={userData} onLogout={handleLogout} />;
  }

  if (authState === 'authenticated' && userRole === 'faculty') {
    return <FacultyDashboard user={userData} onLogout={handleLogout} />;
  }

  return <AuthScreen onLogin={handleLogin} />;
}
