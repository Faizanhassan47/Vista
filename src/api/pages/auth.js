import { endpoints } from '../endpoints';
import { apiRequest, apiRequestRaw } from '../request';

export const authApi = {
  me: (signal) => apiRequest(endpoints.authMe(), { signal }),
  meRaw: (signal) => apiRequestRaw(endpoints.authMe(), { signal }),
  refresh: (signal) => apiRequestRaw(endpoints.authRefresh(), { method: 'POST', signal }),
  login: (formBody, signal) => apiRequestRaw(endpoints.authLogin(), {
    method: 'POST',
    body: formBody,
    signal,
  }),
  logout: (signal) => apiRequestRaw(endpoints.authLogout(), { method: 'POST', signal }),
  passwordPolicy: (signal) => apiRequest(endpoints.authPasswordPolicy(), { signal }),
};

export default authApi;
