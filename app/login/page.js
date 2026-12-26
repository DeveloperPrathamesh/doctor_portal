'use client';
import { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  ShieldCheck,
  Mail,
  Lock,
  Eye,
  EyeOff,
  AlertCircle,
  Loader2,
  ArrowRight,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const getSafeNextPath = (raw) => {
  if (!raw || typeof raw !== 'string') return null;
  if (!raw.startsWith('/') || raw.startsWith('//') || raw.includes(':')) return null;
  const pathOnly = raw.split('?')[0];
  if (pathOnly === '/login' || pathOnly === '/register' || pathOnly === '/unauthorized') {
    return null;
  }
  return raw;
};

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login } = useAuth();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setFieldErrors({});
    setSubmitting(true);

    try {
      const user = await login({ identifier: identifier.trim(), password });
      const safeNext = getSafeNextPath(searchParams.get('next'));

      if (safeNext) {
        router.replace(safeNext);
      } else if (user?.roles?.includes('SUPER_ADMIN')) {
        router.replace('/admin');
      } else if (user?.roles?.includes('DOCTOR')) {
        router.replace('/doctor-dashboard');
      } else if (user?.roles?.includes('PATIENT')) {
        router.replace('/dashboard');
      } else {
        router.replace('/');
      }
    } catch (err) {
      if (err?.details?.length) {
        const mapped = {};
        for (const issue of err.details) {
          mapped[issue.field] = issue.message;
        }
        setFieldErrors(mapped);
      }
      setError({
        code: err?.code,
        message: err?.message || 'Unable to log in. Please try again.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const isWarning = error?.code === 'ACCOUNT_NOT_VERIFIED';

  return (
    <section className="auth-page">
      <div className="auth-card animate-fade-in-up">
        <div className="auth-header">
          <div className="auth-icon-badge">
            <ShieldCheck size={26} />
          </div>
          <h1>
            Welcome <span className="text-gradient">Back</span>
          </h1>
          <p>Sign in with your registered email or phone number</p>
        </div>

        {error && (
          <div
            className={`auth-alert ${isWarning ? 'auth-alert-warning' : 'auth-alert-error'}`}
            role="alert"
          >
            <AlertCircle size={18} style={{ flexShrink: 0, marginTop: '1px' }} />
            <div>
              <span>{error.message}</span>
              {isWarning && (
                <div style={{ marginTop: '6px' }}>
                  <Link
                    href={
                      identifier.trim() && !identifier.includes('@')
                        ? `/verify-phone?phone=${encodeURIComponent(identifier.trim())}`
                        : '/verify-phone'
                    }
                    style={{ fontWeight: 700, color: '#92400e', textDecoration: 'underline' }}
                  >
                    Verify phone number with OTP →
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}

        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          <div className="auth-field">
            <label htmlFor="login-identifier">Email or Phone Number</label>
            <div className="auth-input-wrap">
              <Mail size={16} className="auth-input-icon" />
              <input
                id="login-identifier"
                type="text"
                className={`auth-input has-icon ${fieldErrors.identifier ? 'is-invalid' : ''}`}
                placeholder="e.g. rahul@example.com or +919876543210"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                autoComplete="username"
                required
              />
            </div>
            {fieldErrors.identifier && (
              <span className="auth-field-error">{fieldErrors.identifier}</span>
            )}
          </div>

          <div className="auth-field">
            <label htmlFor="login-password">Password</label>
            <div className="auth-input-wrap">
              <Lock size={16} className="auth-input-icon" />
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                className={`auth-input has-icon has-toggle ${fieldErrors.password ? 'is-invalid' : ''}`}
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                required
              />
              <button
                type="button"
                className="auth-eye-btn"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            {fieldErrors.password && (
              <span className="auth-field-error">{fieldErrors.password}</span>
            )}
          </div>

          <button
            type="submit"
            className="btn btn-primary btn-lg auth-submit-btn"
            disabled={submitting}
            id="login-submit"
          >
            {submitting ? (
              <>
                <Loader2 size={18} className="spin" /> Signing in...
              </>
            ) : (
              <>
                Sign In <ArrowRight size={18} />
              </>
            )}
          </button>
        </form>

        <p className="auth-footer-link">
          Don&apos;t have an account?{' '}
          <Link href="/register">Create a free account</Link>
        </p>
      </div>
    </section>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<section className="auth-page" />}>
      <LoginFormContent />
    </Suspense>
  );
}
