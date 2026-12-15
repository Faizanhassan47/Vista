import { API_BASE_URL } from '../config';
import { apiRequest, endpoints } from '../api';

const root = `${API_BASE_URL}/api/platform`;

export const platformService = {
  branding: (signal) => apiRequest(endpoints.platformBranding(), { signal }),
  updateSetting: (key, value) => apiRequest(endpoints.platformSettings(key), {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ value }),
  }),
  health: (signal) => apiRequest(endpoints.platformHealth(), { signal }),
  dashboardMetrics: (signal) => apiRequest(endpoints.platformDashboardMetrics(), { signal }),
  workQueue: (signal) => apiRequest(endpoints.platformWorkQueue(), { signal }),
  notifications: (unreadOnly = false, signal) => apiRequest(endpoints.platformNotifications(), {
    query: { unread_only: unreadOnly ? 'true' : 'false' },
    signal,
  }),
  markNotificationRead: (notificationId) => apiRequest(endpoints.platformNotificationRead(notificationId), { method: 'PATCH' }),
  searchCases: (params = {}, signal) => apiRequest(endpoints.platformCaseSearch(), { query: params, signal }),
  caseTimeline: (caseId, signal) => apiRequest(endpoints.platformCaseTimeline(caseId), { signal }),
  caseLinks: (caseId, signal) => apiRequest(endpoints.platformCaseLinks(caseId), { signal }),
  createCaseLink: (caseId, body) => apiRequest(endpoints.platformCaseLinks(caseId), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  }),
  createConsultation: (caseId, body) => apiRequest(endpoints.platformCaseConsultations(caseId), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  }),
  reportTemplates: (signal, { includeInactive = false } = {}) => apiRequest(
    `${endpoints.platformReportTemplates()}${includeInactive ? '?include_inactive=true' : ''}`,
    { signal },
  ),
  createReportTemplate: (body) => apiRequest(endpoints.platformReportTemplates(), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  }),
  updateReportTemplate: (id, body) => apiRequest(`${endpoints.platformReportTemplates()}/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  }),
  deleteReportTemplate: (id) => apiRequest(`${endpoints.platformReportTemplates()}/${id}`, {
    method: 'DELETE',
  }),
  ingestionJobs: (signal) => apiRequest(endpoints.platformIngestionJobs(), { signal }),
  batchIngestion: (action, job_ids) => apiRequest(endpoints.platformIngestionBatch(), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, job_ids }),
  }),
  reconciliationItems: (signal) => apiRequest(endpoints.platformReconciliation(), { signal }),
  resolveReconciliation: (itemId, resolvedCaseId) => apiRequest(endpoints.platformReconciliationResolve(itemId), {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ resolved_case_id: resolvedCaseId }),
  }),
  aiModels: (signal) => apiRequest(endpoints.platformAiModels(), { signal }),
  aiJobs: (signal) => apiRequest(endpoints.platformAiJobs(), { signal }),
  hl7Events: (signal) => apiRequest(endpoints.platformHl7Events(), { signal }),
  compatibility: (signal) => apiRequest(endpoints.platformCompatibility(), { signal }),
  addCompatibility: (body) => apiRequest(endpoints.platformCompatibility(), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  }),
  backups: (signal) => apiRequest(endpoints.platformBackups(), { signal }),
  retryIngestion: (id) => apiRequest(endpoints.platformIngestionRetry(id), { method: 'POST' }),
  processIngestion: (id) => apiRequest(endpoints.platformIngestionProcess(id), { method: 'POST' }),
  replayHl7: (id) => apiRequest(endpoints.platformHl7Replay(id), { method: 'POST' }),
  createBackup: (name = 'pathology') => apiRequest(endpoints.platformBackups(), {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name }),
  }),
  getViewerPreferences: (slideId, signal) => apiRequest(endpoints.platformSlideViewerPreferences(slideId), { signal }),
  saveViewerPreferences: (slideId, prefs) => apiRequest(endpoints.platformSlideViewerPreferences(slideId), {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(prefs),
  }),
  deleteSlide: (slideId) => apiRequest(endpoints.platformSlide(slideId), { method: 'DELETE' }),
  deleteCase: (caseId, { confirmFinalized = false } = {}) => apiRequest(
    `${endpoints.platformCase(caseId)}${confirmFinalized ? '?confirm_finalized=true' : ''}`,
    { method: 'DELETE' },
  ),
  hl7Samples: (signal) => apiRequest(endpoints.platformHl7Samples(), { signal }),
  validateHl7: (rawPayload) => apiRequest(endpoints.platformHl7Validate(), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ raw_payload: rawPayload }),
  }),
  simulateHl7: (rawPayload) => apiRequest(endpoints.platformHl7Simulate(), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ raw_payload: rawPayload }),
  }),
  exportAnnotations: (slideId, format = 'geojson') => `${root}/slides/${slideId}/annotations/export?format=${format}`,
};
