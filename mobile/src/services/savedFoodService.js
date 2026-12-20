import { apiRequest } from './api';

export function saveFoodItem(token, payload) {
  return apiRequest('/saved-foods', {
    method: 'POST',
    token,
    body: payload,
  });
}

export function getSavedFoods(token) {
  return apiRequest('/saved-foods', {
    method: 'GET',
    token,
  });
}

export function getSavedFoodById(token, foodId) {
  return apiRequest(`/saved-foods/${foodId}`, {
    method: 'GET',
    token,
  });
}

export function removeSavedFood(token, foodId) {
  return apiRequest(`/saved-foods/${foodId}`, {
    method: 'DELETE',
    token,
  });
}
