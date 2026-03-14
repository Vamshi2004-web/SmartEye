'use client';

import { useState } from 'react';
import { Chrome, Apple } from 'lucide-react';
import './auth.css';

interface AuthScreenProps {
  onLogin: (role: 'student' | 'faculty', user: any) => void;
}

export default function AuthScreen({ onLogin }: AuthScreenProps) {
  const [screen, setScreen] = useState<'role' | 'auth'>('role');
  const [role, setRole] = useState<'student' | 'faculty' | null>(null);
  const [tab, setTab] = useState<'login' | 'signup'>('login');
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    name: '',
    confirmPassword: '',
  });
  const [error, setError] = useState('');

  const validateEmail = (email: string) => {
    return email.endsWith('@mlrit.ac.in');
  };

  const handleRoleSelect = (selectedRole: 'student' | 'faculty') => {
    setRole(selectedRole);
    setScreen('auth');
    setError('');
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
    setError('');
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateEmail(formData.email)) {
      setError('Email must end with @mlrit.ac.in');
      return;
    }

    if (!formData.password) {
      setError('Password is required');
      return;
    }

    try {
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: formData.email,
          password: formData.password,
          role,
        }),
      });
      const data = await res.json();
      if (data.success) {
        onLogin(role!, data.user);
      } else {
        setError(data.message || 'Login failed');
      }
    } catch (err) {
      console.error(err);
      setError('Unable to reach server');
    }
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateEmail(formData.email)) {
      setError('Email must end with @mlrit.ac.in');
      return;
    }

    if (!formData.name) {
      setError('Name is required');
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    try {
      const res = await fetch('/api/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: formData.email,
          password: formData.password,
          name: formData.name,
          role,
        }),
      });
      const data = await res.json();
      if (data.success) {
        // automatically log in after successful sign up
        onLogin(role!, { email: formData.email, name: formData.name, role });
      } else {
        setError(data.message || 'Sign up failed');
      }
    } catch (err) {
      console.error(err);
      setError('Unable to reach server');
    }
  };

  if (screen === 'role') {
    return (
      <div className="role-screen">
        <div className="role-container">
          <div className="role-header">
            <h1>UniPortal</h1>
            <p>Welcome to your university portal</p>
          </div>
          
          <div className="role-buttons">
            <button 
              className="role-btn student"
              onClick={() => handleRoleSelect('student')}
            >
              <div className="role-icon">👨‍🎓</div>
              <div className="role-text">
                <h3>Student</h3>
                <p>Access your courses and grades</p>
              </div>
            </button>
            
            <button 
              className="role-btn faculty"
              onClick={() => handleRoleSelect('faculty')}
            >
              <div className="role-icon">👨‍🏫</div>
              <div className="role-text">
                <h3>Faculty</h3>
                <p>Manage your classes</p>
              </div>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-screen">
      <div className="auth-container">
        <button 
          className="back-btn"
          onClick={() => {
            setScreen('role');
            setError('');
            setFormData({ email: '', password: '', name: '', confirmPassword: '' });
          }}
        >
          ← Back
        </button>

        <div className="auth-header">
          <h1>UniPortal</h1>
          <p>{role === 'student' ? 'Student' : 'Faculty'} Portal</p>
        </div>

        <div className="tabs">
          <button 
            className={`tab ${tab === 'login' ? 'active' : ''}`}
            onClick={() => {
              setTab('login');
              setError('');
            }}
          >
            Login
          </button>
          <button 
            className={`tab ${tab === 'signup' ? 'active' : ''}`}
            onClick={() => {
              setTab('signup');
              setError('');
            }}
          >
            Sign Up
          </button>
        </div>

        {error && <div className="error-message">{error}</div>}

        <form onSubmit={tab === 'login' ? handleLogin : handleSignup} className="auth-form">
          {tab === 'signup' && (
            <div className="form-group">
              <label>Full Name</label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleInputChange}
                placeholder="Enter your full name"
              />
            </div>
          )}

          <div className="form-group">
            <label>Email</label>
            <input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleInputChange}
              placeholder="your.email@mlrit.ac.in"
            />
          </div>

          <div className="form-group">
            <label>Password</label>
            <input
              type="password"
              name="password"
              value={formData.password}
              onChange={handleInputChange}
              placeholder="Enter your password"
            />
          </div>

          {tab === 'signup' && (
            <div className="form-group">
              <label>Confirm Password</label>
              <input
                type="password"
                name="confirmPassword"
                value={formData.confirmPassword}
                onChange={handleInputChange}
                placeholder="Confirm your password"
              />
            </div>
          )}

          <button type="submit" className="submit-btn">
            {tab === 'login' ? 'Login' : 'Sign Up'}
          </button>
        </form>

        <div className="divider">
          <span>or continue with</span>
        </div>

        <div className="social-buttons">
          <button className="social-btn">
            <Chrome size={20} />
            Google
          </button>
          <button className="social-btn">
            <Apple size={20} />
            Apple
          </button>
        </div>
      </div>
    </div>
  );
}
