'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  Stethoscope,
  Building2,
  Users,
  CreditCard,
  IndianRupee,
  FolderKanban,
  Star,
  ScrollText,
  Settings,
  ShieldCheck,
  Menu,
  X,
  Sun,
  Moon,
  LogOut,
  Heart,
} from 'lucide-react';
import ProtectedRoute from '../components/ProtectedRoute';
import { useAuth } from '../context/AuthContext';
import './admin.css';

const ADMIN_NAV_ITEMS = [
  { href: '/admin', label: 'Overview', icon: LayoutDashboard, implemented: true },
  { href: '/admin/doctors', label: 'Doctors', icon: Stethoscope, implemented: true },
  { href: '/admin/clinics', label: 'Clinics', icon: Building2, implemented: false },
  { href: '/admin/users', label: 'Users', icon: Users, implemented: false },
  { href: '/admin/subscriptions', label: 'Subscriptions', icon: CreditCard, implemented: false },
  { href: '/admin/payments', label: 'Payments', icon: IndianRupee, implemented: false },
  { href: '/admin/directory', label: 'Directory', icon: FolderKanban, implemented: false },
  { href: '/admin/reviews', label: 'Reviews', icon: Star, implemented: false },
  { href: '/admin/audit-logs', label: 'Audit Logs', icon: ScrollText, implemented: false },
  { href: '/admin/settings', label: 'Settings', icon: Settings, implemented: false },
];

function AdminShell({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [theme, setTheme] = useState('light');

  useEffect(() => {
    const saved = localStorage.getItem('hb-theme') || 'light';
    setTheme(saved);
    document.documentElement.setAttribute('data-theme', saved);
  }, []);

  const toggleTheme = () => {
    const next = theme === 'light' ? 'dark' : 'light';
    setTheme(next);
    localStorage.setItem('hb-theme', next);
    document.documentElement.setAttribute('data-theme', next);
  };

  const handleLogout = async () => {
    await logout();
    router.replace('/login');
  };

  return (
    <div className="admin-shell">
      <div
        className={`admin-backdrop ${sidebarOpen ? 'open' : ''}`}
        onClick={() => setSidebarOpen(false)}
      />

      <aside className={`admin-sidebar ${sidebarOpen ? 'open' : ''}`} aria-label="Admin navigation">
        <div className="admin-brand">
          <Link href="/admin" className="admin-brand-link" onClick={() => setSidebarOpen(false)}>
            <div className="admin-brand-icon">
              <Heart size={18} strokeWidth={2.5} />
            </div>
            <div>
              <span>HealthBridge</span>
              <span className="admin-brand-sub">Super Admin</span>
            </div>
          </Link>
          <button
            type="button"
            className="admin-sidebar-close"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
          >
            <X size={20} />
          </button>
        </div>

        <nav className="admin-nav">
          {ADMIN_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === '/admin'
                ? pathname === '/admin'
                : pathname === item.href || pathname?.startsWith(`${item.href}/`);

            if (!item.implemented) {
              return (
                <div
                  key={item.href}
                  className="admin-nav-item disabled"
                  aria-disabled="true"
                  title={`${item.label} — coming soon`}
                >
                  <Icon size={17} />
                  <span>{item.label}</span>
                  <span className="admin-nav-soon">Soon</span>
                </div>
              );
            }

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`admin-nav-item ${active ? 'active' : ''}`}
                aria-current={active ? 'page' : undefined}
                onClick={() => setSidebarOpen(false)}
              >
                <Icon size={17} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="admin-sidebar-footer">
          HealthBridge Platform Administration
        </div>
      </aside>

      <div className="admin-main">
        <header className="admin-topbar">
          <div className="admin-topbar-left">
            <button
              type="button"
              className="admin-menu-btn"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
            >
              <Menu size={18} />
            </button>
            <span className="admin-topbar-label">Super Admin Portal</span>
          </div>

          <div className="admin-topbar-actions">
            <span className="admin-role-badge">
              <ShieldCheck size={13} />
              {user?.fullName || 'Super Admin'}
            </span>
            <button
              type="button"
              onClick={toggleTheme}
              className="btn-icon theme-toggle"
              aria-label="Toggle theme"
            >
              {theme === 'light' ? <Moon size={17} /> : <Sun size={17} />}
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="btn btn-secondary btn-sm nav-logout-btn"
              id="admin-logout"
            >
              <LogOut size={14} />
              <span>Logout</span>
            </button>
          </div>
        </header>

        <main className="admin-content">{children}</main>
      </div>
    </div>
  );
}

export default function AdminLayout({ children }) {
  return (
    <ProtectedRoute allowedRoles={['SUPER_ADMIN']}>
      <AdminShell>{children}</AdminShell>
    </ProtectedRoute>
  );
}
