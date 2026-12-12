import { endpoints } from '../endpoints';
import { apiRequest, apiRequestRaw } from '../request';

export const casesApi = {
  list: (params = {}, signal) => apiRequest(endpoints.cases(), { query: params, signal }),
  nextId: (patientId, signal) => apiRequest(endpoints.caseNextId(), {
    query: patientId != null ? { patient_id: patientId } : undefined,
    signal,
  }),
  get: (caseId, signal) => apiRequest(endpoints.case(caseId), { signal }),
  reviewers: (signal) => apiRequest(endpoints.reviewers(), { signal }),
  assignReviewer: (caseId, reviewer) => apiRequest(endpoints.caseReviewer(caseId), {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ reviewer }),
  }),
  updateStatus: (caseId, status, signal) => apiRequest(endpoints.caseStatus(caseId), {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status }),
    signal,
  }),
  delete: (caseId, { confirmFinalized = false } = {}) => apiRequestRaw(
    `${endpoints.platformCase(caseId)}${confirmFinalized ? '?confirm_finalized=true' : ''}`,
    { method: 'DELETE' },
  ),
  search: (params = {}, signal) => apiRequest(endpoints.platformCaseSearch(), { query: params, signal }),
  timeline: (caseId, signal) => apiRequest(endpoints.platformCaseTimeline(caseId), { signal }),
};

export default casesApi;
