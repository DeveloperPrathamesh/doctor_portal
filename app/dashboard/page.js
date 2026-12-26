'use client';
import { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import {
  User,
  Phone,
  Mail,
  CheckCircle2,
  AlertCircle,
  Calendar,
  FileText,
  Bell,
  Search,
  Bot,
  FolderHeart,
  Siren,
  ArrowRight,
  Loader2,
  RefreshCw,
  Edit3,
  Clock,
} from 'lucide-react';
import { apiRequest } from '../lib/apiClient';

const PROFILE_FIELDS = [
  { key: 'fullName', label: 'Full name' },
  { key: 'email', label: 'Email address' },
  { key: 'dateOfBirth', label: 'Date of birth' },
  { key: 'gender', label: 'Gender' },
  { key: 'bloodGroup', label: 'Blood group' },
  { key: 'emergencyContactName', label: 'Emergency contact name' },
  { key: 'emergencyContactPhone', label: 'Emergency contact phone' },
];

const QUICK_ACTIONS = [
  {
    href: '/doctors',
    title: 'Find Doctors',
    desc: 'Search verified specialists',
    icon: Search,
    color: '#4F46E5',
  },
  {
    href: '/ai-navigator',
    title: 'AI Health Navigator',
    desc: 'Check your symptoms',
    icon: Bot,
    color: '#8B5CF6',
  },
  {
    href: '/health-vault',
    title: 'Health Vault',
    desc: 'View your medical records',
    icon: FolderHeart,
    color: '#3B82F6',
  },
  {
    href: '/appointments',
    title: 'My Appointments',
    desc: 'Manage in-person visits',
    icon: Calendar,
    color: '#10B981',
  },
  {
    href: '/profile',
    title: 'Edit Profile',
    desc: 'Update personal details',
    icon: Edit3,
    color: '#F59E0B',
  },
  {
    href: '/emergency',
    title: 'Emergency SOS',
    desc: 'Quick emergency contacts',
    icon: Siren,
    color: '#EF4444',
  },
];

export default function PatientDashboardPage() {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchProfile = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest('/patients/me');
      setProfile(res?.data?.profile || null);
    } catch (err) {
      setError(err?.message || 'Unable to load your dashboard right now.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  const completion = useMemo(() => {
    if (!profile) {
      return { percent: 0, filled: 0, total: PROFILE_FIELDS.length, missing: PROFILE_FIELDS };
    }
    const missing = PROFILE_FIELDS.filter((field) => {
      const value = profile[field.key];
      return value === null || value === undefined || String(value).trim() === '';
    });
    const filled = PROFILE_FIELDS.length - missing.length;
    const percent = Math.round((filled / PROFILE_FIELDS.length) * 100);
    return { percent, filled, total: PROFILE_FIELDS.length, missing };
  }, [profile]);

  if (loading) {
    return (
      <div className="patient-dash" aria-busy="true">
        <div className="container">
          <div className="dash-loading-card glass-card">
            <Loader2 size={28} className="spin" style={{ color: 'var(--primary)' }} />
            <span>Loading your patient dashboard...</span>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="patient-dash">
        <div className="container">
          <div className="dash-error-card glass-card" role="alert">
            <AlertCircle size={28} style={{ color: 'var(--emergency)' }} />
            <h2>Could not load your dashboard</h2>
            <p>{error}</p>
            <button type="button" className="btn btn-primary" onClick={fetchProfile}>
              <RefreshCw size={16} /> Retry
            </button>
          </div>
        </div>
      </div>
    );
  }

  const firstName = profile?.fullName?.split(' ')[0] || 'Patient';

  return (
    <div className="patient-dash">
      <div className="container">
        {/* Welcome Banner */}
        <section className="dash-welcome glass-card animate-fade-in-up">
          <div>
            <h1>
              Welcome back, <span className="text-gradient">{firstName}</span>
            </h1>
            <p>Manage your HealthBridge account, profile details, and care shortcuts in one place.</p>
          </div>
          <Link href="/profile" className="btn btn-primary" id="dash-edit-profile-cta">
            <Edit3 size={16} /> Edit Profile
          </Link>
        </section>

        {/* Top Grid: Profile Summary + Profile Completion */}
        <section className="dash-top-grid animate-fade-in-up stagger-1">
          {/* Profile Summary */}
          <div className="dash-card glass-card">
            <div className="dash-card-header">
              <h2>
                <User size={18} /> Profile Summary
              </h2>
              <Link href="/profile" className="dash-card-link">
                View &amp; edit <ArrowRight size={14} />
              </Link>
            </div>

            <div className="dash-summary-list">
              <div className="dash-summary-row">
                <span className="dash-summary-label">
                  <User size={14} /> Full Name
                </span>
                <span className="dash-summary-value">{profile?.fullName || '—'}</span>
              </div>
              <div className="dash-summary-row">
                <span className="dash-summary-label">
                  <Phone size={14} /> Phone Number
                </span>
                <span className="dash-summary-value">{profile?.phoneNumber || '—'}</span>
              </div>
              <div className="dash-summary-row">
                <span className="dash-summary-label">
                  <Mail size={14} /> Email
                </span>
                <span className="dash-summary-value">{profile?.email || 'Not added'}</span>
              </div>
              <div className="dash-summary-row">
                <span className="dash-summary-label">
                  <CheckCircle2 size={14} /> Verification Status
                </span>
                <span
                  className={`dash-status-pill ${profile?.phoneVerifiedAt ? 'verified' : 'pending'}`}
                >
                  {profile?.phoneVerifiedAt ? 'Phone Verified' : 'Pending Verification'}
                </span>
              </div>
            </div>
          </div>

          {/* Profile Completion */}
          <div className="dash-card glass-card">
            <div className="dash-card-header">
              <h2>Profile Completion</h2>
              <span className="dash-percent-badge">{completion.percent}%</span>
            </div>

            <div className="dash-progress-track" aria-label={`Profile completion ${completion.percent}%`}>
              <div
                className="dash-progress-fill"
                style={{ width: `${completion.percent}%` }}
              />
            </div>

            <p className="dash-completion-sub">
              {completion.filled} of {completion.total} profile details completed. Optional details
              never block account access.
            </p>

            {completion.missing.length > 0 ? (
              <div className="dash-missing-wrap">
                <span className="dash-missing-title">Missing optional details:</span>
                <div className="dash-missing-chips">
                  {completion.missing.map((field) => (
                    <span key={field.key} className="dash-missing-chip">
                      {field.label}
                    </span>
                  ))}
                </div>
                <Link href="/profile" className="btn btn-secondary btn-sm" style={{ marginTop: '12px' }}>
                  Complete Profile <ArrowRight size={14} />
                </Link>
              </div>
            ) : (
              <div className="dash-complete-note">
                <CheckCircle2 size={16} />
                <span>Your profile is complete!</span>
              </div>
            )}
          </div>
        </section>

        {/* Quick Actions */}
        <section className="dash-section animate-fade-in-up stagger-2">
          <div className="dash-section-heading">
            <h2>Quick Actions</h2>
          </div>
          <div className="dash-actions-grid">
            {QUICK_ACTIONS.map((action) => {
              const Icon = action.icon;
              return (
                <Link key={action.href} href={action.href} className="dash-action-card glass-card">
                  <div
                    className="dash-action-icon"
                    style={{ background: `${action.color}15`, color: action.color }}
                  >
                    <Icon size={20} />
                  </div>
                  <div className="dash-action-text">
                    <strong>{action.title}</strong>
                    <span>{action.desc}</span>
                  </div>
                  <ArrowRight size={16} className="dash-action-arrow" />
                </Link>
              );
            })}
          </div>
        </section>

        {/* Honest Empty States Grid */}
        <section className="dash-bottom-grid animate-fade-in-up stagger-3">
          {/* Upcoming Appointments */}
          <div className="dash-card glass-card">
            <div className="dash-card-header">
              <h2>
                <Calendar size={18} /> Upcoming Appointments
              </h2>
              <Link href="/appointments" className="dash-card-link">
                View all <ArrowRight size={14} />
              </Link>
            </div>
            <div className="dash-empty-state">
              <div className="dash-empty-icon">
                <Clock size={24} />
              </div>
              <h3>No upcoming appointments</h3>
              <p>Your booked in-person clinic appointments will appear here once scheduling goes live.</p>
              <Link href="/doctors" className="btn btn-primary btn-sm">
                <Search size={14} /> Find Doctors
              </Link>
            </div>
          </div>

          {/* Recent Medical Records */}
          <div className="dash-card glass-card">
            <div className="dash-card-header">
              <h2>
                <FileText size={18} /> Recent Medical Records
              </h2>
              <Link href="/health-vault" className="dash-card-link">
                Health Vault <ArrowRight size={14} />
              </Link>
            </div>
            <div className="dash-empty-state">
              <div className="dash-empty-icon">
                <FolderHeart size={24} />
              </div>
              <h3>No medical records yet</h3>
              <p>Prescriptions, lab reports, and consultation summaries will appear here once available.</p>
              <Link href="/health-vault" className="btn btn-secondary btn-sm">
                Open Health Vault
              </Link>
            </div>
          </div>

          {/* Notifications */}
          <div className="dash-card glass-card">
            <div className="dash-card-header">
              <h2>
                <Bell size={18} /> Notifications
              </h2>
            </div>
            <div className="dash-empty-state">
              <div className="dash-empty-icon">
                <Bell size={24} />
              </div>
              <h3>No notifications</h3>
              <p>Appointment reminders and account updates will appear here soon.</p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
