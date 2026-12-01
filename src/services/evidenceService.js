import { API_BASE_URL } from '../config';
import { apiFetch } from '../api';

async function request(path, options = {}) {
  const response = await apiFetch(`${API_BASE_URL}${path}`, options);
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const detail = data?.detail;
    const message = typeof detail === 'string'
      ? detail
      : Array.isArray(detail)
        ? detail.map((item) => item?.msg).filter(Boolean).join('; ')
        : `Request failed (${response.status})`;
    throw new Error(message || `Request failed (${response.status})`);
  }
  return data;
}

export const evidenceService = {
  list: (slideId, params = {}, signal) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') query.set(key, String(value));
    });
    const suffix = query.toString() ? `?${query}` : '';
    return request(`/api/slides/${slideId}/ai/evidence${suffix}`, { signal });
  },

  project: (slideId, signal) => request(`/api/slides/${slideId}/ai/evidence/project`, {
    method: 'POST',
    signal,
  }),

  get: (findingId, signal) => request(`/api/ai/evidence/${findingId}`, { signal }),

  review: (findingId, { action, reason = null, correction = null } = {}, signal) => request(`/api/ai/evidence/${findingId}/review`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, reason, correction }),
    signal,
  }),

  fusionRuns: (slideId, signal) => request(`/api/slides/${slideId}/ai/fusion/runs`, { signal }),

  startFusion: (slideId, parameters = {}, signal) => request(`/api/slides/${slideId}/ai/fusion/runs`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(parameters),
    signal,
  }),

  fusionRun: (runId, signal) => request(`/api/ai/fusion/runs/${runId}`, { signal }),

  caseFusionSummary: (caseId, signal) => request(`/api/cases/${caseId}/ai/fusion/summary`, { signal }),

  reportEvidence: (caseId, signal) => request(`/api/cases/${caseId}/ai/report-evidence`, { signal }),

  verifiedReportDraft: (caseId, { findingIds = null, fusionGroupIds = null } = {}, signal) => request(`/api/cases/${caseId}/ai-report-draft`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      finding_ids: findingIds,
      fusion_group_ids: fusionGroupIds,
    }),
    signal,
  }),
};
