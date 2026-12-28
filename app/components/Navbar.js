'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import { Menu, X, Heart, Phone, Sun, Moon, Stethoscope, LogOut, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const PUBLIC_NAV_LINKS = [
  { href: '/doctors', label: 'Find Doctors' },
  { href: '/ai-navigator', label: 'AI Navigator' },
  { href: '/pharmacy', label: 'Pharmacy' },
];

const PATIENT_NAV_LINKS = [
  { href: '/dashboard', label: 'Dashboard' },
  { href: '/doctors', label: 'Find Doctors' },
  { href: '/ai-navigator', label: 'AI Navigator' },
  { href: '/pharmacy', label: 'Pharmacy' },
  { href: '/health-vault', label: 'Health Vault' },
  { href: '/appointments', label: 'Appointments' },
  { href: '/profile', label: 'Profile' },
];

// Only existing implemented doctor routes are shown until future pages ship
const DOCTOR_NAV_LINKS = [
  { href: '/doctor-dashboard', label: 'Doctor Dashboard' },
  { href: '/doctor-profile', label: 'My Profile' },
];

// Reserved for admin portal — never shows patient or doctor links
const ADMIN_NAV_LINKS = [
  { href: '/admin', label: 'Admin Dashboard' },
];

export default function Navbar() {
  const router = useRouter();
  const pathname = usePathname();
  const { user, isAuthenticated, hasRole, logout } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [theme, setTheme] = useState('light');

  const isSuperAdmin = isAuthenticated && hasRole('SUPER_ADMIN');
  const isDoctor = isAuthenticated && !isSuperAdmin && hasRole('DOCTOR');
  const isPatient = isAuthenticated && !isSuperAdmin && !isDoctor && hasRole('PATIENT');

  const navLinks = isSuperAdmin
    ? ADMIN_NAV_LINKS
    : isDoctor
      ? DOCTOR_NAV_LINKS
      : isPatient
        ? PATIENT_NAV_LINKS
        : PUBLIC_NAV_LINKS;

  const showEmergency = !isSuperAdmin;

  const isActive = (href) => pathname === href || pathname?.startsWith(`${href}/`);

  const handleLogout = async () => {
    await logout();
    setIsOpen(false);
    router.push('/');
  };

  useEffect(() => {
    const saved = localStorage.getItem('hb-theme') || 'light';
    setTheme(saved);
    document.documentElement.setAttribute('data-theme', saved);

    const handleScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const toggleTheme = () => {
    const next = theme === 'light' ? 'dark' : 'light';
    setTheme(next);
    localStorage.setItem('hb-theme', next);
    document.documentElement.setAttribute('data-theme', next);
  };

  if (pathname?.startsWith('/admin')) {
    return null;
  }

  return (
    <nav className={`navbar ${scrolled ? 'navbar-scrolled' : ''}`}>
      <div className="navbar-inner container">
        {/* Logo */}
        <Link href={isSuperAdmin ? '/admin' : isDoctor ? '/doctor-dashboard' : isPatient ? '/dashboard' : '/'} className="navbar-logo" id="nav-logo">
          <div className="navbar-logo-icon">
            <Heart size={22} strokeWidth={2.5} />
          </div>
          <span className="navbar-logo-text">Health<span className="text-gradient">Bridge</span></span>
        </Link>

        {/* Desktop Links */}
        <div className="navbar-links">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={`navbar-link ${isActive(link.href) ? 'active' : ''}`}
              aria-current={isActive(link.href) ? 'page' : undefined}
              id={`nav-${link.label.toLowerCase().replace(/\s+/g, '-')}`}
            >
              {link.label}
            </Link>
          ))}
        </div>

        {/* Right Actions */}
        <div className="navbar-actions">
          {!isAuthenticated && (
            <Link href="/doctor-dashboard" className="btn-doctor-nav" id="nav-doctor-dashboard" title="Doctor & Clinic Practice Portal">
              <Stethoscope size={14} />
              <span>Doctor Portal</span>
            </Link>
          )}
          {showEmergency && (
            <Link href="/emergency" className="btn-emergency-nav" id="nav-emergency">
              <Phone size={14} />
              <span>Emergency</span>
            </Link>
          )}
          <button onClick={toggleTheme} className="btn-icon theme-toggle" id="theme-toggle" aria-label="Toggle theme">
            {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
          </button>
          {isAuthenticated ? (
            <>
              {isPatient || isSuperAdmin || isDoctor ? (
                <Link
                  href={isSuperAdmin ? '/admin' : isDoctor ? '/doctor-profile' : '/profile'}
                  className="nav-user-pill"
                  title={
                    isSuperAdmin
                      ? 'Go to Admin Dashboard'
                      : isDoctor
                        ? 'View & manage your doctor profile'
                        : 'View & edit your profile'
                  }
                  style={{ textDecoration: 'none' }}
                >
                  <User size={13} />
                  {user?.fullName?.split(' ')[0] || 'Account'}
                </Link>
              ) : (
                <span className="nav-user-pill" title={user?.email || user?.phoneNumber}>
                  <User size={13} />
                  {user?.fullName?.split(' ')[0] || 'Account'}
                </span>
              )}
              <button
                type="button"
                onClick={handleLogout}
                className="btn btn-secondary btn-sm nav-logout-btn"
                id="nav-logout"
              >
                <LogOut size={14} />
                <span>Logout</span>
              </button>
            </>
          ) : (
            <>
              <Link href="/login" className="btn btn-secondary btn-sm" id="nav-login">
                Login
              </Link>
              <Link href="/register" className="btn btn-primary btn-sm" id="nav-register">
                Register
              </Link>
            </>
          )}
          <button
            className="navbar-hamburger"
            onClick={() => setIsOpen(!isOpen)}
            aria-label="Toggle menu"
            id="nav-hamburger"
          >
            {isOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      {isOpen && (
        <div className="navbar-mobile animate-fade-in">
          <div className="navbar-mobile-links">
            {!isAuthenticated && (
              <Link href="/doctor-dashboard" className="navbar-mobile-link doctor-mobile-link" onClick={() => setIsOpen(false)}>
                <Stethoscope size={16} /> <strong>Doctor Practice Portal</strong>
              </Link>
            )}
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={`navbar-mobile-link ${isActive(link.href) ? 'active' : ''}`}
                aria-current={isActive(link.href) ? 'page' : undefined}
                onClick={() => setIsOpen(false)}
              >
                {link.label}
              </Link>
            ))}
            {showEmergency && (
              <Link href="/emergency" className="navbar-mobile-link emergency-link" onClick={() => setIsOpen(false)}>
                <Phone size={16} /> Emergency SOS
              </Link>
            )}
            {isPatient && (
              <Link href="/second-opinion" className="navbar-mobile-link" onClick={() => setIsOpen(false)}>
                Second Opinion
              </Link>
            )}
            {isAuthenticated ? (
              <button
                type="button"
                className="navbar-mobile-link"
                style={{ textAlign: 'left', background: 'transparent', border: 'none', cursor: 'pointer', width: '100%' }}
                onClick={handleLogout}
              >
                <LogOut size={16} /> Logout ({user?.fullName?.split(' ')[0]})
              </button>
            ) : (
              <>
                <Link href="/login" className="navbar-mobile-link" onClick={() => setIsOpen(false)}>
                  Login
                </Link>
                <Link href="/register" className="navbar-mobile-link" onClick={() => setIsOpen(false)}>
                  Create Account
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </nav>
  );
}
