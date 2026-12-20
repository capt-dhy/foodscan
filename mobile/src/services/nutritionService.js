import { apiRequest } from './api';

export function calculateNutrition(token, items) {
  return apiRequest('/nutrition/calculate', {
    method: 'POST',
    token,
    body: { items },
  });
}

export function getNutritionInfo(token, foodId) {
  const clean = encodeURIComponent(String(foodId || '').trim());
  return apiRequest(`/nutrition/${clean}`, {
    method: 'GET',
    token,
  });
}
