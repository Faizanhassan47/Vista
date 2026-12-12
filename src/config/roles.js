export const USER_ROLES = [
  { value: 'Super Administrator', label: 'Super Administrator' },
  { value: 'System Administrator', label: 'System Administrator' },
  { value: 'Laboratory Manager', label: 'Laboratory Manager / Supervisor' },
  { value: 'Pathologist', label: 'Pathologist' },
];

export const SYSTEM_ADMIN_ROLE = 'System Administrator';
export const SUPER_ADMIN_ROLE = 'Super Administrator';
export const LAB_MANAGER_ROLE = 'Laboratory Manager';
export const PATHOLOGIST_ROLE = 'Pathologist';
export const AUDITOR_ROLE = 'Auditor';

export const PROTECTED_SUPER_ADMIN_USERNAMES = new Set(['etddev', 'etdadmin']);

export function isProtectedSuperAdmin(username) {
  return PROTECTED_SUPER_ADMIN_USERNAMES.has(String(username || '').toLowerCase());
}

export function isAdministratorRole(role) {
  return role === SYSTEM_ADMIN_ROLE || role === SUPER_ADMIN_ROLE;
}

export function isSuperAdminUser(user) {
  if (!user) return false;
  return user.role === SUPER_ADMIN_ROLE || isProtectedSuperAdmin(user.username);
}

export function isIntakeRole(role) {
  return role === SUPER_ADMIN_ROLE || role === SYSTEM_ADMIN_ROLE || role === LAB_MANAGER_ROLE;
}

export function canWriteClinicalRecord(role) {
  return isAdministratorRole(role) || role === PATHOLOGIST_ROLE;
}

export function isClinicalReadRole(role) {
  return role === SYSTEM_ADMIN_ROLE || role === LAB_MANAGER_ROLE || role === PATHOLOGIST_ROLE || role === AUDITOR_ROLE;
}

export function isAuditorRole(role) {
  return role === AUDITOR_ROLE;
}

/**
 * Feature / page capabilities derived from the signed-in user profile role.
 * Use these everywhere (routes, nav, page actions) so access is consistent.
 */
export const ROLE_ACCESS = {
  [SUPER_ADMIN_ROLE]: {
    dashboard: true,
    slides: true,
    caseLibrary: true,
    casesWorkspace: true,
    createCase: true,
    patients: true,
    aiFeatures: true,
    help: true,
    platform: true,
    adminUsers: true,
    adminSettings: true,
    adminLogs: true,
    adminAiLicensing: true,
    adminAiFeatures: true,
  },
  [SYSTEM_ADMIN_ROLE]: {
    dashboard: true,
    slides: true,
    caseLibrary: true,
    casesWorkspace: true,
    createCase: true,
    patients: true,
    aiFeatures: true,
    help: true,
    platform: true,
    adminUsers: true,
    adminSettings: true,
    adminLogs: false,
    adminAiLicensing: false,
    adminAiFeatures: false,
  },
  [LAB_MANAGER_ROLE]: {
    dashboard: true,
    slides: true,
    caseLibrary: true,
    casesWorkspace: true,
    createCase: true,
    patients: true,
    aiFeatures: true,
    help: true,
    platform: true,
    adminUsers: false,
    adminSettings: false,
    adminLogs: false,
    adminAiLicensing: false,
    adminAiFeatures: false,
  },
  [PATHOLOGIST_ROLE]: {
    dashboard: true,
    slides: true,
    caseLibrary: true,
    casesWorkspace: true,
    createCase: false,
    patients: false,
    aiFeatures: true,
    help: true,
    platform: false,
    adminUsers: false,
    adminSettings: false,
    adminLogs: false,
    adminAiLicensing: false,
    adminAiFeatures: false,
  },
  [AUDITOR_ROLE]: {
    dashboard: true,
    slides: true,
    caseLibrary: true,
    casesWorkspace: true,
    createCase: false,
    patients: false,
    aiFeatures: false,
    help: true,
    platform: false,
    adminUsers: false,
    adminSettings: false,
    adminLogs: false,
    adminAiLicensing: false,
    adminAiFeatures: false,
  },
};

const EMPTY_ACCESS = Object.freeze({
  dashboard: false,
  slides: false,
  caseLibrary: false,
  casesWorkspace: false,
  createCase: false,
  patients: false,
  aiFeatures: false,
  help: false,
  platform: false,
  adminUsers: false,
  adminSettings: false,
  adminLogs: false,
  adminAiLicensing: false,
  adminAiFeatures: false,
});

/** Access map for the current user profile (role + protected usernames). */
export function getUserAccess(user) {
  if (!user?.role) return EMPTY_ACCESS;
  if (isProtectedSuperAdmin(user.username)) {
    return { ...ROLE_ACCESS[SUPER_ADMIN_ROLE] };
  }
  return { ...(ROLE_ACCESS[user.role] || EMPTY_ACCESS) };
}

export function userHasAccess(user, capability) {
  return Boolean(getUserAccess(user)[capability]);
}
