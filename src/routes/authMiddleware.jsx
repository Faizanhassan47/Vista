import { Link, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../modules/auth/AuthProvider';
import Login from '../modules/auth/Login';
import { getUserAccess, userHasAccess } from '../config/roles';
import { APP_URLS, APP_URL_AUTH, getLocationAuthPolicy, getUrlAuthPolicy } from './appUrls';

function LoadingScreen() {
  return (
    <main className="route-loading" aria-live="polite">
      <span className="loading-spinner" /> Loading workspace...
    </main>
  );
}

function AccessDenied({ title, role }) {
  return (
    <main className="not-found" id="main-content" role="alert">
      <h1>Access denied</h1>
      <p>
        Your account role{role ? ` (${role})` : ''} cannot open {title || 'this page'}.
        Contact a system administrator if you need access.
      </p>
      <Link className="btn-primary route-link" to={APP_URLS.home}>Return to dashboard</Link>
    </main>
  );
}

/**
 * Check access from the signed-in user profile role against a URL policy.
 */
export function evaluateAuthAccess(user, loading, policy) {
  if (loading) return { type: 'loading' };
  if (!policy) return { type: 'allow' };
  if (policy.auth === 'public' || policy.capability === 'public') return { type: 'allow' };

  if (!user) return { type: 'login' };

  const capability = policy.capability;
  if (!capability) return { type: 'allow' };

  if (userHasAccess(user, capability)) return { type: 'allow' };

  return {
    type: 'denied',
    title: policy.title,
    role: user.role,
    to: APP_URLS.home,
  };
}

/**
 * Route middleware: reads the current user profile (role) and only renders
 * the page when that role has the capability for this URL.
 *
 * Direct URL entry, sidebar links, and redirects all go through the same check.
 */
export default function AuthMiddleware({
  path,
  capability,
  children,
  fallbackPath = APP_URLS.home,
  denyMode = 'redirect',
}) {
  const { user, loading } = useAuth();
  const location = useLocation();

  let policy;
  if (capability) {
    policy = { capability, ...(path ? APP_URL_AUTH[path] : null), title: path ? APP_URL_AUTH[path]?.title : 'Page' };
  } else if (path) {
    policy = APP_URL_AUTH[path] || getUrlAuthPolicy(path);
  } else {
    policy = getLocationAuthPolicy(location.pathname, location.search);
  }

  if (policy.redirectTo) {
    return <Navigate to={policy.redirectTo} replace />;
  }

  const decision = evaluateAuthAccess(user, loading, policy);

  if (decision.type === 'loading') return <LoadingScreen />;
  if (decision.type === 'login') return <Login />;
  if (decision.type === 'denied') {
    if (denyMode === 'message') {
      return <AccessDenied title={decision.title} role={decision.role} />;
    }
    return <Navigate to={decision.to || fallbackPath} replace state={{ accessDenied: decision.title }} />;
  }

  return children;
}

/** Hook: role-based access for the current signed-in user profile. */
export function useRoleAccess() {
  const { user, loading } = useAuth();
  const access = getUserAccess(user);
  return {
    user,
    loading,
    role: user?.role || null,
    access,
    can: (capability) => userHasAccess(user, capability),
    canOpenPath: (pathname, search = '') => {
      const policy = getLocationAuthPolicy(pathname, search);
      return evaluateAuthAccess(user, false, policy).type === 'allow';
    },
  };
}

export { LoadingScreen, AccessDenied };
