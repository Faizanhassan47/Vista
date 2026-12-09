import { endpoints } from '../endpoints';
import { apiRequest } from '../request';

export const adminApi = {
  users: (signal) => apiRequest(endpoints.users(), { signal }),
  createUser: (body, signal) => apiRequest(endpoints.users(), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal,
  }),
  deleteUser: (id, signal) => apiRequest(endpoints.user(id), { method: 'DELETE', signal }),
  updateUserRole: (id, role) => apiRequest(endpoints.userRole(id), {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ role }),
  }),
  updateUserStatus: (id, isActive) => apiRequest(endpoints.userStatus(id), {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ is_active: isActive }),
  }),
  resetUserPassword: (id, password) => apiRequest(endpoints.userPassword(id), {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password }),
  }),
  auditEvents: (signal) => apiRequest(endpoints.platformAudit(), { signal }),
  branding: (signal) => apiRequest(endpoints.platformBranding(), { signal }),
  updateSetting: (key, value) => apiRequest(endpoints.platformSettings(key), {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ value }),
  }),
};

export default adminApi;
