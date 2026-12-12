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
  organizations: (signal) => apiRequest(endpoints.organizations(), { signal }),
  createOrganization: (body, signal) => apiRequest(endpoints.organizations(), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal,
  }),
  deleteOrganization: (id, signal) => apiRequest(endpoints.organization(id), { method: 'DELETE', signal }),
  updateOrganization: (id, body, signal) => apiRequest(endpoints.organization(id), {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal,
  }),
  organizationBranches: (organizationNumber, signal) => apiRequest(endpoints.organizationBranches(), {
    query: organizationNumber != null ? { organization_number: organizationNumber } : undefined,
    signal,
  }),
  createOrganizationBranch: (body, signal) => apiRequest(endpoints.organizationBranches(), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal,
  }),
  updateOrganizationBranch: (id, body, signal) => apiRequest(endpoints.organizationBranch(id), {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal,
  }),
  deleteOrganizationBranch: (id, signal) => apiRequest(endpoints.organizationBranch(id), { method: 'DELETE', signal }),
  auditEvents: (signal) => apiRequest(endpoints.platformAudit(), { signal }),
  branding: (signal) => apiRequest(endpoints.platformBranding(), { signal }),
  updateSetting: (key, value) => apiRequest(endpoints.platformSettings(key), {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ value }),
  }),
};

export default adminApi;
