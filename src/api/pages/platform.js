import { endpoints } from '../endpoints';
import { apiRequest } from '../request';

export const platformApi = {
  branding: (signal) => apiRequest(endpoints.platformBranding(), { signal }),
  health: (signal) => apiRequest(endpoints.platformHealth(), { signal }),
  dashboardMetrics: (signal) => apiRequest(endpoints.platformDashboardMetrics(), { signal }),
  workQueue: (signal) => apiRequest(endpoints.platformWorkQueue(), { signal }),
  audit: (signal) => apiRequest(endpoints.platformAudit(), { signal }),
  updateSetting: (key, value) => apiRequest(endpoints.platformSettings(key), {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ value }),
  }),
  notifications: (unreadOnly = false, signal) => apiRequest(endpoints.platformNotifications(), {
    query: { unread_only: unreadOnly ? 'true' : 'false' },
    signal,
  }),
  markNotificationRead: (id) => apiRequest(endpoints.platformNotificationRead(id), { method: 'PATCH' }),
  ingestionJobs: (signal) => apiRequest(endpoints.platformIngestionJobs(), { signal }),
  backups: (signal) => apiRequest(endpoints.platformBackups(), { signal }),
  createBackup: (name = 'pathology') => apiRequest(endpoints.platformBackups(), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name }),
  }),
};

export default platformApi;
