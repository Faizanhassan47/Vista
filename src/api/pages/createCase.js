import { endpoints } from '../endpoints';
import { apiRequest, apiRequestRaw } from '../request';

export const createCaseApi = {
  nextId: (patientId, signal) => apiRequest(endpoints.caseNextId(), {
    query: patientId != null ? { patient_id: patientId } : undefined,
    signal,
  }),
  reviewers: (signal) => apiRequest(endpoints.reviewers(), { signal }),
  create: (formData, signal) => apiRequestRaw(endpoints.cases(), { method: 'POST', body: formData, signal }),
  abortCreate: (caseId, signal) => apiRequestRaw(endpoints.caseAbortCreate(caseId), { method: 'DELETE', signal }),
  addSlide: (caseId, formData, signal) => apiRequestRaw(endpoints.caseSlides(caseId), { method: 'POST', body: formData, signal }),
  addImaging: (caseId, formData, signal) => apiRequestRaw(endpoints.caseImaging(caseId), { method: 'POST', body: formData, signal }),
  assignReviewer: (caseId, reviewer) => apiRequest(endpoints.caseReviewer(caseId), {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ reviewer }),
  }),
};

export default createCaseApi;
