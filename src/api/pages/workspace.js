import { endpoints } from '../endpoints';
import { apiRequest, apiRequestRaw } from '../request';

export const workspaceApi = {
  listCases: (params = {}, signal) => apiRequest(endpoints.cases(), { query: params, signal }),
  getCase: (caseId, signal) => apiRequest(endpoints.case(caseId), { signal }),
  getStatus: (signal) => apiRequest(endpoints.status(), { signal }),
  getBranding: (signal) => apiRequest(endpoints.platformBranding(), { signal }),
  reviewers: (signal) => apiRequest(endpoints.reviewers(), { signal }),
  updateCaseStatus: (caseId, status, signal) => apiRequest(endpoints.caseStatus(caseId), {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status }),
    signal,
  }),
  assignReviewer: (caseId, reviewer) => apiRequest(endpoints.caseReviewer(caseId), {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ reviewer }),
  }),
  addSlide: (caseId, formData, signal) => apiRequestRaw(endpoints.caseSlides(caseId), { method: 'POST', body: formData, signal }),
  addImaging: (caseId, formData, signal) => apiRequestRaw(endpoints.caseImaging(caseId), { method: 'POST', body: formData, signal }),
  updateSlide: (slideId, body, signal) => apiRequest(endpoints.slide(slideId), {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal,
  }),
  updateSlideQc: (slideId, body, signal) => apiRequest(endpoints.slideQc(slideId), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal,
  }),
  deleteSlide: (slideId, signal) => apiRequestRaw(endpoints.platformSlide(slideId), { method: 'DELETE', signal }),
  deleteCase: (caseId, signal) => apiRequestRaw(endpoints.platformCase(caseId), { method: 'DELETE', signal }),
  listReviewNotes: (caseId, signal) => apiRequest(endpoints.caseReviewNotes(caseId), { signal }),
  addReviewNote: (caseId, body, signal) => apiRequest(endpoints.caseReviewNotes(caseId), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal,
  }),
  abortCreate: (caseId, signal) => apiRequestRaw(endpoints.caseAbortCreate(caseId), { method: 'DELETE', signal }),
};

export default workspaceApi;
