'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  Users,
  Calendar,
  Clock,
  FileText,
  Stethoscope,
  IndianRupee,
  ShieldCheck,
  BadgeCheck,
  BarChart3,
  Star,
  AlertCircle,
  Loader2,
  RefreshCw,
  ArrowRight,
  Award,
  GraduationCap,
  CheckCircle2,
  XCircle,
  Ban,
  History,
  User,
} from 'lucide-react';
import { apiRequest } from '../lib/apiClient';

const STATUS_META = {
  DRAFT: {
    label: 'Draft — Not Submitted',
    color: 'var(--text-secondary)',
    bg: 'var(--bg-tertiary)',
    icon: FileText,
    banner:
      'Complete your professional details, specialties, qualifications, and required verification documents to submit your application for review.',
  },
  PENDING_REVIEW: {
    label: 'Pending Review',
    color: '#92400e',
    bg: 'var(--warning-light)',
    icon: Clock,
    banner:
      'Your application is currently under review by the HealthBridge team. Your profile is locked while verification is in progress.',
  },
  APPROVED: {
    label: 'Verified',
    color: '#065f46',
    bg: 'var(--accent-light)',
    icon: BadgeCheck,
    banner:
      'Your medical credentials have been verified and approved by HealthBridge.',
  },
  REJECTED: {
    label: 'Rejected',
    color: '#991b1b',
    bg: 'var(--emergency-light)',
    icon: XCircle,
    banner:
      'Your verification application was rejected. Open My Profile to view review notes.',
  },
  NEEDS_INFORMATION: {
    label: 'Needs Information',
    color: '#92400e',
    bg: 'var(--warning-light)',
    icon: AlertCircle,
    banner:
      'Additional information was requested during review. Open My Profile to view review notes.',
  },
  SUSPENDED: {
    label: 'Suspended',
    color: '#991b1b',
    bg: 'var(--emergency-light)',
    icon: Ban,
    banner:
      'Your doctor profile is currently suspended. Please contact platform support for assistance.',
  },
};

const formatDateTime = (value) => {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const getInitials = (name) => {
  if (!name) return 'DR';
  const parts = name.replace(/^dr\.?\s+/i, '').trim().split(/\s+/);
  return parts
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('') || 'DR';
};

export default function DoctorDashboardPage() {
  const [activeTab, setActiveTab] = useState('queue');
  const [profile, setProfile] = useState(null);
  const [application, setApplication] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [profileRes, statusRes] = await Promise.all([
        apiRequest('/doctors/me'),
        apiRequest('/doctors/me/application-status'),
      ]);
      setProfile(profileRes?.data?.profile || null);
      setApplication(statusRes?.data?.application || null);
    } catch (err) {
      setError(err?.message || 'Unable to load your doctor dashboard.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  if (loading) {
    return (
      <div className="doctor-portal">
        <div className="container" style={{ paddingTop: '48px', paddingBottom: '64px' }}>
          <div
            className="glass-card"
            style={{
              padding: '48px 24px',
              textAlign: 'center',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '12px',
            }}
          >
            <Loader2 size={32} className="spin" style={{ color: 'var(--primary)' }} />
            <h2>Loading Doctor Dashboard</h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: 'var(--text-sm)' }}>
              Fetching your live profile and verification status...
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="doctor-portal">
        <div className="container" style={{ paddingTop: '48px', paddingBottom: '64px' }}>
          <div
            className="glass-card"
            style={{
              padding: '48px 24px',
              textAlign: 'center',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '12px',
            }}
          >
            <AlertCircle size={32} style={{ color: 'var(--emergency)' }} />
            <h2>Unable to Load Dashboard</h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: 'var(--text-sm)' }}>
              {error || 'Doctor profile could not be found.'}
            </p>
            <button type="button" className="btn btn-primary" onClick={loadDashboard}>
              <RefreshCw size={15} /> Retry
            </button>
          </div>
        </div>
      </div>
    );
  }

  const status = profile.profileStatus || application?.profileStatus || 'DRAFT';
  const statusMeta = STATUS_META[status] || STATUS_META.DRAFT;
  const StatusIcon = statusMeta.icon;

  const primarySpecialty =
    profile.specialties?.find((s) => s.isPrimary) || profile.specialties?.[0] || null;
  const completion = profile.profileCompletion || {
    percent: 0,
    completed: 0,
    total: 0,
    missing: [],
  };
  const history = application?.history || [];
  const docCount = profile.verificationDocuments?.length || 0;
  const specCount = profile.specialties?.length || 0;
  const qualCount = profile.qualifications?.length || 0;

  return (
    <div className="doctor-portal">
      <div className="container">
        {/* Top Doctor Profile Banner (Live Data) */}
        <div className="doctor-portal-header glass-card animate-fade-in-up">
          <div className="doc-main-info">
            <div className="doc-avatar-wrap">
              <div
                className="doc-dashboard-avatar"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: 'var(--primary-gradient)',
                  color: '#fff',
                  fontSize: '1.5rem',
                  fontWeight: 800,
                }}
              >
                {getInitials(profile.fullName)}
              </div>
            </div>

            <div className="doc-text-info">
              <div className="doc-name-badge">
                <h1>{profile.fullName}</h1>
                <span
                  className="doc-reg-badge"
                  style={{
                    background: statusMeta.bg,
                    color: statusMeta.color,
                  }}
                >
                  <StatusIcon size={14} /> {statusMeta.label}
                </span>
                {primarySpecialty && (
                  <span className="clinic-type-badge">{primarySpecialty.specialtyName}</span>
                )}
              </div>

              <p className="doc-clinic-name">
                <Stethoscope size={14} /> Reg: {profile.medicalRegistrationNumber} •{' '}
                {profile.registrationCouncil} ({profile.registrationState})
              </p>

              <div className="doc-badges-row">
                {profile.professionalTitle && (
                  <span className="doc-pill-tag">{profile.professionalTitle}</span>
                )}
                <span className="doc-pill-tag">
                  {profile.yearsOfExperience ?? 0} yrs experience
                </span>
                <span className="doc-pill-tag green-tag">In-Person Consultations</span>
              </div>
            </div>
          </div>

          <div className="doc-header-actions">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={loadDashboard}
            >
              <RefreshCw size={14} /> Refresh
            </button>
            <Link href="/doctor-profile" className="btn btn-primary btn-sm">
              <User size={14} /> Manage Profile
            </Link>
          </div>
        </div>

        {/* Verification Status Notice */}
        <div
          className="glass-card animate-fade-in-up"
          style={{
            marginTop: '16px',
            padding: '16px 20px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '12px',
            background: statusMeta.bg,
            color: statusMeta.color,
            border: '1px solid var(--border-color)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flex: '1 1 320px' }}>
            <StatusIcon size={20} style={{ flexShrink: 0 }} />
            <div style={{ fontSize: 'var(--text-sm)' }}>
              <strong>{statusMeta.label}:</strong> {statusMeta.banner}
            </div>
          </div>
          {status === 'DRAFT' && (
            <Link href="/doctor-profile" className="btn btn-primary btn-sm">
              Complete &amp; Submit <ArrowRight size={14} />
            </Link>
          )}
        </div>

        {/* Honest Summary Metric Cards */}
        <div className="doctor-stats-grid animate-fade-in-up stagger-1" style={{ marginTop: '20px' }}>
          <div className="doc-stat-card glass-card">
            <div className="stat-icon-circle blue-icon">
              <CheckCircle2 size={22} />
            </div>
            <div>
              <span className="stat-card-title">Profile Completion</span>
              <strong className="stat-card-number">{completion.percent}%</strong>
              <span className="stat-card-sub">
                {completion.completed} of {completion.total} items completed
              </span>
            </div>
          </div>

          <div className="doc-stat-card glass-card">
            <div className="stat-icon-circle purple-icon">
              <Award size={22} />
            </div>
            <div>
              <span className="stat-card-title">Credentials Added</span>
              <strong className="stat-card-number">
                {specCount} / {qualCount}
              </strong>
              <span className="stat-card-sub">
                {specCount} specialt{specCount === 1 ? 'y' : 'ies'} • {qualCount} qualification
                {qualCount === 1 ? '' : 's'}
              </span>
            </div>
          </div>

          <div className="doc-stat-card glass-card">
            <div className="stat-icon-circle amber-icon">
              <FileText size={22} />
            </div>
            <div>
              <span className="stat-card-title">Verification Docs</span>
              <strong className="stat-card-number">{docCount}</strong>
              <span className="stat-card-sub">
                {docCount === 0 ? 'Upload required certificates' : 'Uploaded privately'}
              </span>
            </div>
          </div>

          <div className="doc-stat-card glass-card">
            <div className="stat-icon-circle emerald-icon">
              <Users size={22} />
            </div>
            <div>
              <span className="stat-card-title">Today&apos;s Appointments</span>
              <strong className="stat-card-number">—</strong>
              <span className="stat-card-sub">Appointments API not connected yet</span>
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="doc-tabs-bar animate-fade-in-up stagger-2">
          <button
            type="button"
            className={`doc-tab ${activeTab === 'queue' ? 'active' : ''}`}
            onClick={() => setActiveTab('queue')}
          >
            <Users size={16} /> Live OPD Queue
          </button>
          <button
            type="button"
            className={`doc-tab ${activeTab === 'consultation' ? 'active' : ''}`}
            onClick={() => setActiveTab('consultation')}
          >
            <Stethoscope size={16} /> Clinical Workspace &amp; Rx
          </button>
          <button
            type="button"
            className={`doc-tab ${activeTab === 'schedule' ? 'active' : ''}`}
            onClick={() => setActiveTab('schedule')}
          >
            <Calendar size={16} /> Slots &amp; Availability
          </button>
          <button
            type="button"
            className={`doc-tab ${activeTab === 'analytics' ? 'active' : ''}`}
            onClick={() => setActiveTab('analytics')}
          >
            <BarChart3 size={16} /> Practice Analytics
          </button>
          <button
            type="button"
            className={`doc-tab ${activeTab === 'reviews' ? 'active' : ''}`}
            onClick={() => setActiveTab('reviews')}
          >
            <Star size={16} /> Patient Reviews
          </button>
          <button
            type="button"
            className={`doc-tab ${activeTab === 'verification' ? 'active' : ''}`}
            onClick={() => setActiveTab('verification')}
          >
            <History size={16} /> Verification History ({history.length})
          </button>
        </div>

        {/* Tab Content */}
        <div className="doc-tab-content animate-fade-in">
          {activeTab === 'queue' && (
            <EmptyModuleCard
              icon={<Users size={36} />}
              title="No Live OPD Queue Yet"
              description="Patient appointments, check-in tokens, and in-person visit queues will appear here automatically once the appointment booking backend is connected."
              actionHref="/doctor-profile"
              actionLabel="Review My Profile & Readiness"
            />
          )}

          {activeTab === 'consultation' && (
            <EmptyModuleCard
              icon={<Stethoscope size={36} />}
              title="Clinical Workspace Not Connected Yet"
              description="Patient vitals, clinical notes, and digital prescriptions will be available here once consultations and medical records are connected."
              actionHref="/doctor-profile"
              actionLabel="Manage My Profile"
            />
          )}

          {activeTab === 'schedule' && (
            <EmptyModuleCard
              icon={<Calendar size={36} />}
              title="Clinic Slots & Availability Coming Soon"
              description="Clinic locations, OPD schedules, consultation fees, and leave blocks will appear here once the clinic management module is connected."
              actionHref="/doctor-profile"
              actionLabel="Manage My Profile"
            />
          )}

          {activeTab === 'analytics' && (
            <EmptyModuleCard
              icon={<IndianRupee size={36} />}
              title="Revenue & Consultation Analytics Not Configured"
              description="Real consultation counts, average wait times, and billing summaries will appear here once appointment and payment records exist. No placeholder figures are shown."
              actionHref="/doctor-profile"
              actionLabel="Manage My Profile"
            />
          )}

          {activeTab === 'reviews' && (
            <EmptyModuleCard
              icon={<ShieldCheck size={36} />}
              title="No Patient Reviews Yet"
              description="Verified patient ratings and reviews will appear here after completed in-person visits once the review module is enabled."
              actionHref="/doctor-profile"
              actionLabel="Manage My Profile"
            />
          )}

          {activeTab === 'verification' && (
            <div className="glass-card" style={{ padding: '24px' }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: '16px',
                  flexWrap: 'wrap',
                  gap: '10px',
                }}
              >
                <div>
                  <h2 style={{ fontSize: 'var(--text-lg)', marginBottom: '4px' }}>
                    Verification &amp; Onboarding History
                  </h2>
                  <p style={{ fontSize: 'var(--text-xs)', color: 'var(--text-secondary)' }}>
                    Real status events recorded for your doctor profile.
                  </p>
                </div>
                <Link href="/doctor-profile" className="btn btn-secondary btn-sm">
                  Open Full Profile <ArrowRight size={14} />
                </Link>
              </div>

              {history.length === 0 ? (
                <div
                  style={{
                    padding: '32px 16px',
                    textAlign: 'center',
                    border: '1px dashed var(--border-color)',
                    borderRadius: 'var(--radius-md)',
                    color: 'var(--text-secondary)',
                    fontSize: 'var(--text-sm)',
                  }}
                >
                  No verification events yet. Once you submit your application from{' '}
                  <Link href="/doctor-profile">My Profile</Link>, your review timeline will appear here.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {history.map((item) => (
                    <div
                      key={item.id}
                      style={{
                        padding: '14px 16px',
                        border: '1px solid var(--border-color)',
                        borderRadius: 'var(--radius-md)',
                        background: 'var(--bg-primary)',
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: '8px',
                          flexWrap: 'wrap',
                          fontWeight: 700,
                          fontSize: 'var(--text-sm)',
                        }}
                      >
                        <span>
                          {item.actionType} ({item.fromStatus} → {item.toStatus})
                        </span>
                        <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-tertiary)' }}>
                          {formatDateTime(item.createdAt)} • v{item.submissionVersion}
                        </span>
                      </div>
                      {item.messageToDoctor && (
                        <p
                          style={{
                            marginTop: '6px',
                            fontSize: 'var(--text-xs)',
                            color: 'var(--text-secondary)',
                          }}
                        >
                          {item.messageToDoctor}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* Quick Credentials Summary */}
              <div
                style={{
                  marginTop: '20px',
                  paddingTop: '16px',
                  borderTop: '1px solid var(--border-light)',
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: '16px',
                  fontSize: 'var(--text-xs)',
                  color: 'var(--text-secondary)',
                }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                  <Award size={14} /> {specCount} specialt{specCount === 1 ? 'y' : 'ies'}
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                  <GraduationCap size={14} /> {qualCount} qualification{qualCount === 1 ? '' : 's'}
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                  <FileText size={14} /> {docCount} document{docCount === 1 ? '' : 's'} uploaded
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function EmptyModuleCard({ icon, title, description, actionHref, actionLabel }) {
  return (
    <div
      className="glass-card"
      style={{
        padding: '48px 24px',
        textAlign: 'center',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: '12px',
      }}
    >
      <div style={{ color: 'var(--text-tertiary)' }}>{icon}</div>
      <h2 style={{ fontSize: 'var(--text-xl)', margin: 0 }}>{title}</h2>
      <p
        style={{
          color: 'var(--text-secondary)',
          fontSize: 'var(--text-sm)',
          maxWidth: '520px',
          lineHeight: 1.6,
        }}
      >
        {description}
      </p>
      {actionHref && actionLabel && (
        <Link href={actionHref} className="btn btn-primary btn-sm" style={{ marginTop: '6px' }}>
          {actionLabel} <ArrowRight size={14} />
        </Link>
      )}
    </div>
  );
}
