import { apiRequest } from './api';

export function createMeal(token, payload) {
  return apiRequest('/meals', {
    method: 'POST',
    token,
    body: payload,
  });
}

export function getUserMeals(token) {
  return apiRequest('/meals', {
    method: 'GET',
    token,
  });
}

export function getMealById(token, mealId) {
  return apiRequest(`/meals/${mealId}`, {
    method: 'GET',
    token,
  });
}

export function updateMeal(token, mealId, updates) {
  return apiRequest(`/meals/${mealId}`, {
    method: 'PATCH',
    token,
    body: updates,
  });
}

export function deleteMeal(token, mealId) {
  return apiRequest(`/meals/${mealId}`, {
    method: 'DELETE',
    token,
  });
}
