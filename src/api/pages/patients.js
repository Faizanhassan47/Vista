import { endpoints } from '../endpoints';
import { apiRequest } from '../request';
import { API_BASE_URL } from '../../config';

function normalizePatientUpdate(patient) {
  return Object.fromEntries(Object.entries(patient).filter(([, value]) => value !== '' && value !== undefined));
}

export const patientsApi = {
  list: (filters, signal) => apiRequest(endpoints.patients(), { query: filters, signal }),
  duplicates: (filters, signal) => apiRequest(endpoints.patientsDuplicates(), { query: filters, signal }),
  create: (patient, signal) => apiRequest(endpoints.patients(), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(patient),
    signal,
  }),
  get: (id, signal) => apiRequest(endpoints.patient(id), { signal }),
  update: (id, patient, signal) => apiRequest(endpoints.patient(id), {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(normalizePatientUpdate(patient)),
    signal,
  }),
  delete: (id, cascade = true, signal) => apiRequest(
    `${endpoints.patient(id)}?cascade_cases=${cascade ? 'true' : 'false'}`,
    { method: 'DELETE', signal },
  ),
  profile: (id, signal) => apiRequest(endpoints.patientProfile(id), { signal }),
  history: (id, signal) => apiRequest(endpoints.patientHistory(id), { signal }),
  saveHistory: (id, history, signal) => apiRequest(endpoints.patientHistory(id), {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(history),
    signal,
  }),
  cases: (id, filters = {}, signal) => apiRequest(endpoints.patientCases(id), { query: filters, signal }),
  linkCase: (id, payload, signal) => apiRequest(endpoints.patientCases(id), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    signal,
  }),
  tests: (id, filters = {}, signal) => apiRequest(endpoints.patientTests(id), { query: filters, signal }),
  createTest: (id, payload, signal) => apiRequest(endpoints.patientTests(id), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    signal,
  }),
  reports: (id, signal) => apiRequest(endpoints.patientReports(id), { signal }),
  slides: (id, signal) => apiRequest(endpoints.patientSlides(id), { signal }),
  notes: (id, filters = {}, signal) => apiRequest(endpoints.patientNotes(id), { query: filters, signal }),
  createNote: (id, payload, signal) => apiRequest(endpoints.patientNotes(id), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    signal,
  }),
  updateNote: (id, noteId, payload, signal) => apiRequest(endpoints.patientNote(id, noteId), {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    signal,
  }),
  documents: (id, signal) => apiRequest(endpoints.patientDocuments(id), { signal }),
  uploadDocument: (id, formData, signal) => apiRequest(endpoints.patientDocuments(id), {
    method: 'POST',
    body: formData,
    signal,
  }),
  documentUrl: (id, documentId) => `${API_BASE_URL}${endpoints.patientDocumentDownload(id, documentId)}`,
  timeline: (id, filters = {}, signal) => apiRequest(endpoints.patientTimeline(id), { query: filters, signal }),
  exportUrl: (id) => `${API_BASE_URL}${endpoints.patientExport(id)}`,
  exportPdfUrl: (id) => `${API_BASE_URL}${endpoints.patientExportPdf(id)}`,
  importPreview: (document, confirm = false, signal) => apiRequest(endpoints.patientsImport(), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ document, confirm }),
    signal,
  }),
};

export default patientsApi;
