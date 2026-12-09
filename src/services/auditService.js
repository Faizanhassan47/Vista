import { adminApi } from '../api';

/** @deprecated Prefer `import { adminApi } from '../api'`. */
export async function getAuditEvents({ signal } = {}) {
  const data = await adminApi.auditEvents(signal);
  return Array.isArray(data) ? data : [];
}
