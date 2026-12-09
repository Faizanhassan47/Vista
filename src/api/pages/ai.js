import { endpoints } from '../endpoints';
import { apiRequest } from '../request';

export const aiApi = {
  features: (signal) => apiRequest(endpoints.aiFeatures(), { signal }),
  mySubscription: (signal) => apiRequest(endpoints.aiMySubscription(), { signal }),
  entitlements: (signal) => apiRequest(endpoints.aiMyEntitlements(), { signal }),
  setFeaturePreference: (id, isEnabled) => apiRequest(endpoints.aiFeaturePreference(id), {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ is_enabled: isEnabled }),
  }),
  adminFeatures: (signal) => apiRequest(endpoints.adminAiFeatures(), { signal }),
  adminSubscriptions: (signal) => apiRequest(endpoints.adminAiSubscriptions(), { signal }),
  subscriptionHistory: (userId, signal) => apiRequest(endpoints.adminAiSubscription(userId), { signal }),
  plans: (signal) => apiRequest(endpoints.aiSubscriptionPlans(), { signal }),
  neuromriPredict: (body, signal) => apiRequest(endpoints.neuromriPredict(), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal,
  }),
  verifyModality: (body, signal) => apiRequest(endpoints.neuromriVerifyModality(), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal,
  }),
};

export default aiApi;
