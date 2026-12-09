/**
 * APIs used by the home / dashboard shell (auth check, branding, status, case list).
 */
import { endpoints } from '../endpoints';
import { apiRequest, apiRequestRaw } from '../request';

export const homeApi = {
  /** Current signed-in user (rotates session cookies). */
  getMe: (signal) => apiRequest(endpoints.authMe(), { signal }),

  /** Lab branding for header / theme. */
  getBranding: (signal) => apiRequest(endpoints.platformBranding(), { signal }),

  /** Backend + OpenSlide status. */
  getStatus: (signal) => apiRequest(endpoints.status(), { signal }),

  /** Recent / searchable cases shown from the home shell. */
  listCases: (params = {}, signal) => apiRequest(endpoints.cases(), { query: params, signal }),

  /** Raw fetch when the caller needs Response (e.g. non-JSON). */
  getMeRaw: (signal) => apiRequestRaw(endpoints.authMe(), { signal }),
};

export default homeApi;
