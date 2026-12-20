import { apiRequest } from './api';

export function submitFeedback(token, payload) {
  return apiRequest('/feedback', {
    method: 'POST',
    token,
    body: payload,
  });
}

export function getMyFeedback(token) {
  return apiRequest('/feedback/my', {
    method: 'GET',
    token,
  });
}
