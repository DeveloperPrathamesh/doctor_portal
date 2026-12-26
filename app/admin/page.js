'use client';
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
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const SUMMARY_CARDS = [
  { label: 'Total Registered Users', icon: Users, color: '#4F46E5' },
  { label: 'Total Doctors', icon: Stethoscope, color: '#0EA5E9' },
  { label: 'Pending Doctor Verifications', icon: ShieldAlert, color: '#F59E0B' },
  { label: 'Total Clinics', icon: Building2, color: '#10B981' },
  { label: 'Pending Clinic Claims', icon: ClipboardCheck, color: '#EC4899' },
  { label: 'Active Subscriptions', icon: CreditCard, color: '#8B5CF6' },
  { label: 'Total Platform Revenue', icon: IndianRupee, color: '#059669' },
];

export default function AdminOverviewPage() {
  const { user } = useAuth();
  const adminName = user?.fullName || 'Super Admin';

  return (
    <div>
      {/* Welcome */}
      <section className="admin-welcome">
        <div>
          <h1>
            Welcome, <span className="text-gradient">{adminName}</span>
          </h1>
          <p>Platform Overview — monitor verifications, clinics, subscriptions, and governance.</p>
        </div>
      </section>

      {/* Summary Cards (Honest Placeholders — No Fake Numbers) */}
      <section>
        <h2 className="admin-section-title">Platform Overview</h2>
        <div className="admin-stats-grid">
          {SUMMARY_CARDS.map((card) => {
            const Icon = card.icon;
            return (
              <div key={card.label} className="admin-stat-card">
                <div className="admin-stat-top">
                  <span className="admin-stat-label">{card.label}</span>
                  <div
                    className="admin-stat-icon"
                    style={{ background: `${card.color}18`, color: card.color }}
                  >
                    <Icon size={17} />
                  </div>
                </div>
                <div className="admin-stat-value">—</div>
                <span className="admin-stat-placeholder">Data will appear once connected</span>
              </div>
            );
          })}
        </div>
      </section>

      {/* Activity & Pending Actions */}
      <section className="admin-panels-grid">
        <div className="admin-panel">
          <div className="admin-panel-header">
            <Activity size={17} style={{ color: 'var(--primary)' }} />
            <h3>Recent Platform Activity</h3>
          </div>
          <div className="admin-empty-box">
            <Activity size={24} style={{ color: 'var(--text-tertiary)' }} />
            <p>No activity feed connected yet. Data will appear once the admin audit API is connected.</p>
          </div>
        </div>

        <div className="admin-panel">
          <div className="admin-panel-header">
            <Clock size={17} style={{ color: 'var(--warning)' }} />
            <h3>Pending Actions</h3>
          </div>
          <div className="admin-empty-box">
            <Clock size={24} style={{ color: 'var(--text-tertiary)' }} />
            <p>Verification and claim queues will appear here once admin review APIs are connected.</p>
          </div>
        </div>
      </section>

      {/* Quick Links */}
      <section>
        <h2 className="admin-section-title">Quick Links</h2>
        <div className="admin-quick-grid">
          <div className="admin-quick-card" aria-disabled="true">
            <div>
              <h4>Doctor Verification Queue</h4>
              <p>Review pending medical council credentials and documents.</p>
            </div>
            <span className="admin-nav-soon">Soon</span>
          </div>

          <div className="admin-quick-card" aria-disabled="true">
            <div>
              <h4>Clinic Management &amp; Claims</h4>
              <p>Moderate clinic directory listings and review ownership claims.</p>
            </div>
            <span className="admin-nav-soon">Soon</span>
          </div>
        </div>
      </section>
    </div>
  );
}
