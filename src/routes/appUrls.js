/**
 * Central catalog of every frontend app URL (page routes).
 * Access is driven by the signed-in user profile role via `capability`
 * keys that map to ROLE_ACCESS in config/roles.js.
 */

export const APP_URLS = {
  home: '/',
  dashboard: '/dashboard',
  slides: '/slides',
  caseLibrary: '/case-library',
  caseRecord: '/case-library/:caseId',
  cases: '/cases',
  createCase: '/create-case',
  patients: '/patients',
  patientProfile: '/patients/:patientId',
  aiFeatures: '/ai-features',
  help: '/help',
  platform: '/platform',
  admin: '/admin',
  adminSettings: '/admin/settings',
  adminLogs: '/admin/logs',
  adminAiLicensing: '/admin/ai-licensing',
  adminAiFeatures: '/admin/ai-features',
};

export function caseRecordUrl(caseId) {
  return `/case-library/${encodeURIComponent(caseId)}`;
}

export function patientProfileUrl(patientId) {
  return `/patients/${encodeURIComponent(patientId)}`;
}

export function casesWorkspaceUrl(query = {}) {
  const params = new URLSearchParams();
  Object.entries(query).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') params.set(key, String(value));
  });
  const qs = params.toString();
  return qs ? `${APP_URLS.cases}?${qs}` : APP_URLS.cases;
}

/**
 * Auth policy for each app URL.
 * `capability` must match a key in ROLE_ACCESS / getUserAccess().
 */
export const APP_URL_AUTH = {
  [APP_URLS.home]: { capability: 'dashboard', title: 'Dashboard' },
  [APP_URLS.dashboard]: { capability: 'dashboard', title: 'Dashboard', redirectTo: APP_URLS.home },
  [APP_URLS.slides]: { capability: 'slides', title: 'Slide Library' },
  [APP_URLS.caseLibrary]: { capability: 'caseLibrary', title: 'Case Library' },
  [APP_URLS.caseRecord]: { capability: 'caseLibrary', title: 'Case Library' },
  [APP_URLS.cases]: { capability: 'casesWorkspace', title: 'Cases workspace' },
  [APP_URLS.createCase]: { capability: 'createCase', title: 'Create Case' },
  [APP_URLS.patients]: { capability: 'patients', title: 'Patient directory' },
  [APP_URLS.patientProfile]: { capability: 'patients', title: 'Patient profile' },
  [APP_URLS.aiFeatures]: { capability: 'aiFeatures', title: 'AI Extensions' },
  [APP_URLS.help]: { capability: 'help', title: 'Help Center' },
  [APP_URLS.platform]: { capability: 'platform', title: 'Platform operations' },
  [APP_URLS.admin]: { capability: 'adminUsers', title: 'Organization Management' },
  [APP_URLS.adminSettings]: { capability: 'adminSettings', title: 'System settings' },
  [APP_URLS.adminLogs]: { capability: 'adminLogs', title: 'Activity logs' },
  [APP_URLS.adminAiLicensing]: { capability: 'adminAiLicensing', title: 'AI licensing' },
  [APP_URLS.adminAiFeatures]: { capability: 'adminAiFeatures', title: 'AI model management' },
};

/** Resolve auth policy for a pathname (supports :param patterns). */
export function getUrlAuthPolicy(pathname) {
  const exact = APP_URL_AUTH[pathname];
  if (exact) return { path: pathname, ...exact };

  const match = Object.entries(APP_URL_AUTH).find(([pattern]) => {
    if (!pattern.includes(':')) return false;
    const regex = new RegExp(`^${pattern.replace(/:[^/]+/g, '[^/]+')}$`);
    return regex.test(pathname);
  });

  if (match) return { path: match[0], ...match[1] };
  return { path: pathname, capability: 'dashboard', title: 'Page' };
}

/**
 * Resolve policy for a full location (path + query).
 * `/cases?createCase=1` requires createCase capability, not only casesWorkspace.
 */
export function getLocationAuthPolicy(pathname, search = '') {
  const params = new URLSearchParams(search);
  if ((pathname === APP_URLS.cases || pathname === APP_URLS.createCase) && params.get('createCase') === '1') {
    return { path: APP_URLS.createCase, ...APP_URL_AUTH[APP_URLS.createCase] };
  }
  if (pathname === APP_URLS.createCase) {
    return { path: APP_URLS.createCase, ...APP_URL_AUTH[APP_URLS.createCase] };
  }
  return getUrlAuthPolicy(pathname);
}

export default APP_URLS;
