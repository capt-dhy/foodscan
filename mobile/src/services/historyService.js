import { apiRequest } from './api';

export function getUserHistory(token, { page = 1, limit = 20 } = {}) {
  return apiRequest(`/history?page=${page}&limit=${limit}`, {
    method: 'GET',
    token,
  });
}

export function getHistoryItem(token, type, id) {
  return apiRequest(`/history/${type}/${id}`, {
    method: 'GET',
    token,
  });
}
