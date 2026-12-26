'use client';
import Link from 'next/link';
import { ShieldAlert, ArrowLeft, LayoutDashboard } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function UnauthorizedPage() {
  const { user, isAuthenticated } = useAuth();

  const dashboardHref = user?.roles?.includes('DOCTOR')
    ? '/doctor-dashboard'
    : user?.roles?.includes('PATIENT')
      ? '/appointments'
      : '/';

  const dashboardLabel = user?.roles?.includes('DOCTOR')
    ? 'Go to Doctor Dashboard'
    : user?.roles?.includes('PATIENT')
      ? 'Go to My Appointments'
      : 'Back to Home';

  return (
    <section className="auth-page">
      <div className="auth-card animate-fade-in-up" style={{ textAlign: 'center' }}>
        <div
          className="auth-icon-badge"
          style={{ background: 'var(--emergency-light)', color: 'var(--emergency)' }}
        >
          <ShieldAlert size={28} />
        </div>
        <h1 style={{ fontSize: 'var(--text-3xl)', fontWeight: 800, marginBottom: '8px' }}>
          Access Denied
        </h1>
        <p style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)', marginBottom: '24px', lineHeight: 1.6 }}>
          You don&apos;t have permission to view this page with your current account role.
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {isAuthenticated && (
            <Link href={dashboardHref} className="btn btn-primary btn-lg auth-submit-btn">
              <LayoutDashboard size={16} /> {dashboardLabel}
            </Link>
          )}
          <Link href="/" className="btn btn-secondary auth-submit-btn">
            <ArrowLeft size={16} /> Back to Home
          </Link>
        </div>
      </div>
    </section>
  );
}
