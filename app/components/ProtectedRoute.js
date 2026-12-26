'use client';
import { useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

/**
 * Reusable client-side route guard powered by AuthContext.
 * Reuses the single global /auth/me hydration — never triggers duplicate /auth/me calls.
 *
 * Never trusts role values from URL params, localStorage, or sessionStorage.
 */
export default function ProtectedRoute({
  children,
  allowedRoles = null,
  redirectTo = '/unauthorized',
}) {
  const { user, loading, isAuthenticated } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  const rolesRequired =
    Array.isArray(allowedRoles) && allowedRoles.length > 0 ? allowedRoles : null;
  const isAuthorized =
    isAuthenticated &&
    (!rolesRequired || rolesRequired.some((role) => user?.roles?.includes(role)));

  useEffect(() => {
    if (loading) return;

    if (!isAuthenticated) {
      if (pathname !== '/login') {
        const currentUrl =
          typeof window !== 'undefined'
            ? `${window.location.pathname}${window.location.search}`
            : pathname;
        const loginUrl =
          currentUrl && currentUrl !== '/'
            ? `/login?next=${encodeURIComponent(currentUrl)}`
            : '/login';
        router.replace(loginUrl);
      }
      return;
    }

    if (!isAuthorized && pathname !== redirectTo) {
      router.replace(redirectTo);
    }
  }, [loading, isAuthenticated, isAuthorized, pathname, redirectTo, router]);

  if (loading || !isAuthenticated || !isAuthorized) {
    return (
      <section className="auth-page" aria-busy="true">
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px', color: 'var(--text-secondary)' }}>
          <Loader2 size={28} className="spin" style={{ color: 'var(--primary)' }} />
          <span style={{ fontSize: 'var(--text-sm)', fontWeight: 500 }}>
            {loading ? 'Verifying your session...' : 'Redirecting...'}
          </span>
        </div>
      </section>
    );
  }

  return children;
}
