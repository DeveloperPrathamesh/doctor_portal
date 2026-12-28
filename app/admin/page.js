'use client';
import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  Users,
  Stethoscope,
  ShieldAlert,
  Building2,
  ClipboardCheck,
  CreditCard,
  IndianRupee,
  Activity,
  Clock,
  RefreshCw,
  AlertCircle,
  Loader2,
  ArrowRight,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/apiClient';

const numberFmt = new Intl.NumberFormat('en-IN');

const formatCount = (value) => numberFmt.format(Number(value || 0));

const formatRelativeTime = (isoDate) => {
  if (!isoDate) return '';
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const formatActionLabel = (action) =>
  String(action || '')
    .toLowerCase()
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());

export default function AdminOverviewPage() {
  const { user } = useAuth();
  const adminName = user?.fullName || 'Super Admin';

  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  const loadOverview = useCallback(async ({ isRefresh = false } = {}) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError(null);

    try {
      const res = await apiRequest('/admin/dashboard/overview');
      setOverview(res?.data || null);
    } catch (err) {
      setError(err?.message || 'Unable to load platform overview metrics.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const metrics = overview?.metrics;
  const breakdowns = overview?.breakdowns;
  const pending = overview?.pendingActions;
  const activityItems = overview?.recentActivity?.items || [];

  const isMetricUnconfigured = (metric) =>
    !metric || (typeof metric === 'object' && metric.status === 'NOT_CONFIGURED');

  const cards = [
    {
      label: 'Total Registered Users',
      icon: Users,
      color: '#4F46E5',
      value: metrics ? formatCount(metrics.totalRegisteredUsers) : '—',
      sub: breakdowns?.userAccountStatus
        ? `${formatCount(breakdowns.userAccountStatus.ACTIVE)} active • ${formatCount(breakdowns.userAccountStatus.PENDING_VERIFICATION)} pending`
        : 'All user accounts',
      unconfigured: false,
    },
    {
      label: 'Total Doctors',
      icon: Stethoscope,
      color: '#0EA5E9',
      value: metrics ? formatCount(metrics.totalDoctors) : '—',
      sub: breakdowns?.doctorProfileStatus
        ? `${formatCount(breakdowns.doctorProfileStatus.APPROVED)} approved • ${formatCount(breakdowns.doctorProfileStatus.DRAFT)} draft`
        : 'All doctor profiles',
      unconfigured: false,
    },
    {
      label: 'Pending Doctor Verifications',
      icon: ShieldAlert,
      color: '#F59E0B',
      value: metrics ? formatCount(metrics.pendingDoctorVerifications) : '—',
      sub: 'Profiles awaiting review',
      unconfigured: false,
    },
    {
      label: 'Total Clinics',
      icon: Building2,
      color: '#10B981',
      value: metrics ? formatCount(metrics.totalClinics) : '—',
      sub: breakdowns?.clinicListingStatus
        ? `${formatCount(breakdowns.clinicListingStatus.ACTIVE)} active listings`
        : 'All clinic listings',
      unconfigured: false,
    },
    {
      label: 'Pending Clinic Claims',
      icon: ClipboardCheck,
      color: '#EC4899',
      value: metrics ? formatCount(metrics.pendingClinicClaims) : '—',
      sub: 'Claims awaiting review',
      unconfigured: false,
    },
    {
      label: 'Active Subscriptions',
      icon: CreditCard,
      color: '#8B5CF6',
      value: isMetricUnconfigured(metrics?.activeSubscriptions)
        ? 'Not configured'
        : formatCount(metrics.activeSubscriptions.value),
      sub: 'Subscription module not yet enabled',
      unconfigured: isMetricUnconfigured(metrics?.activeSubscriptions),
    },
    {
      label: 'Total Platform Revenue',
      icon: IndianRupee,
      color: '#059669',
      value: isMetricUnconfigured(metrics?.totalPlatformRevenue)
        ? 'Not configured'
        : `₹${formatCount(metrics.totalPlatformRevenue.value)}`,
      sub: 'Payment module not yet enabled',
      unconfigured: isMetricUnconfigured(metrics?.totalPlatformRevenue),
    },
  ];

  return (
    <div className="admin-overview">
      {/* Welcome Banner */}
      <section className="admin-welcome">
        <div>
          <h1>
            Welcome, <span className="text-gradient">{adminName}</span>
          </h1>
          <p>
            Platform Overview — monitor live users, doctor verifications, clinic listings, and
            pending claims.
          </p>
        </div>

        <div className="admin-welcome-actions">
          {overview?.generatedAt && (
            <span className="admin-updated-label">
              Updated {formatRelativeTime(overview.generatedAt)}
            </span>
          )}
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => loadOverview({ isRefresh: true })}
            disabled={loading || refreshing}
            id="admin-refresh-btn"
          >
            {refreshing ? (
              <>
                <Loader2 size={14} className="spin" /> Refreshing...
              </>
            ) : (
              <>
                <RefreshCw size={14} /> Refresh
              </>
            )}
          </button>
        </div>
      </section>

      {/* Error State */}
      {error && (
        <div className="admin-error-banner" role="alert">
          <div className="admin-error-content">
            <AlertCircle size={20} style={{ flexShrink: 0 }} />
            <div>
              <strong>Unable to load overview data</strong>
              <p>{error}</p>
            </div>
          </div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => loadOverview()}>
            <RefreshCw size={14} /> Retry
          </button>
        </div>
      )}

      {/* Loading State */}
      {loading && !overview ? (
        <div className="admin-loading-panel" aria-busy="true">
          <Loader2 size={28} className="spin" style={{ color: 'var(--primary)' }} />
          <span>Loading live platform metrics...</span>
        </div>
      ) : (
        <>
          {/* Summary Metric Cards */}
          <section className="admin-section">
            <h2 className="admin-section-title">Platform Overview</h2>
            <div className="admin-stats-grid">
              {cards.map((card) => {
                const Icon = card.icon;
                return (
                  <div key={card.label} className="admin-stat-card">
                    <div className="admin-stat-top">
                      <span className="admin-stat-label">{card.label}</span>
                      <div
                        className="admin-stat-icon"
                        style={{ background: `${card.color}18`, color: card.color }}
                      >
                        <Icon size={20} />
                      </div>
                    </div>
                    <div
                      className={`admin-stat-value ${card.unconfigured ? 'is-unconfigured' : ''}`}
                    >
                      {card.value}
                    </div>
                    <span className="admin-stat-placeholder">{card.sub}</span>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Recent Activity & Pending Actions */}
          <section className="admin-panels-grid admin-section">
            <div className="admin-panel">
              <div className="admin-panel-header">
                <Activity size={18} style={{ color: 'var(--primary)' }} />
                <h3>Recent Platform Activity</h3>
              </div>

              {activityItems.length > 0 ? (
                <ul className="admin-activity-list">
                  {activityItems.map((item) => (
                    <li key={item.id} className="admin-activity-item">
                      <div className="admin-activity-dot" />
                      <div className="admin-activity-body">
                        <strong>{item.subjectName}</strong>
                        <span>
                          {formatActionLabel(item.type)} — {formatActionLabel(item.action)} (
                          {formatActionLabel(item.status)})
                        </span>
                      </div>
                      <span className="admin-activity-time">
                        {formatRelativeTime(item.occurredAt)}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="admin-empty-box">
                  <Activity size={26} style={{ color: 'var(--text-tertiary)' }} />
                  <strong>No recent events yet</strong>
                  <p>
                    Doctor verification history and clinic claim submissions will appear here
                    automatically as they occur.
                  </p>
                </div>
              )}
            </div>

            <div className="admin-panel">
              <div className="admin-panel-header">
                <Clock size={18} style={{ color: 'var(--warning)' }} />
                <h3>Pending Actions</h3>
              </div>

              <div className="admin-pending-list">
                <div className="admin-pending-item">
                  <div className="admin-pending-info">
                    <ShieldAlert size={18} style={{ color: '#F59E0B', flexShrink: 0 }} />
                    <div>
                      <strong>Doctor Verifications</strong>
                      <span>Profiles in PENDING_REVIEW status</span>
                    </div>
                  </div>
                  <span className="admin-pending-count">
                    {pending ? formatCount(pending.pendingDoctorVerifications) : '—'}
                  </span>
                </div>

                <div className="admin-pending-item">
                  <div className="admin-pending-info">
                    <ClipboardCheck size={18} style={{ color: '#EC4899', flexShrink: 0 }} />
                    <div>
                      <strong>Clinic Ownership Claims</strong>
                      <span>Requests in PENDING status</span>
                    </div>
                  </div>
                  <span className="admin-pending-count">
                    {pending ? formatCount(pending.pendingClinicClaims) : '—'}
                  </span>
                </div>
              </div>
            </div>
          </section>

          {/* Quick Links */}
          <section className="admin-section">
            <h2 className="admin-section-title">Quick Links</h2>
            <div className="admin-quick-grid">
              <Link href="/admin/doctors" className="admin-quick-card is-link">
                <div>
                  <h4>Doctor Verification Queue</h4>
                  <p>Review pending medical council credentials and documents.</p>
                </div>
                <ArrowRight size={18} style={{ color: 'var(--primary)', flexShrink: 0 }} />
              </Link>

              <div className="admin-quick-card" aria-disabled="true">
                <div>
                  <h4>Clinic Management &amp; Claims</h4>
                  <p>Moderate clinic directory listings and review ownership claims.</p>
                </div>
                <span className="admin-nav-soon">Soon</span>
              </div>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
