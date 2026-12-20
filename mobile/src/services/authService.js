import { apiRequest } from './api';

export function registerAccount({ name, email, password }) {
  return apiRequest('/auth/register', {
    method: 'POST',
    body: {
      name: String(name || '').trim(),
      email: String(email || '').trim().toLowerCase(),
      password,
    },
  });
}

export function loginAccount({ email, password }) {
  return apiRequest('/auth/login', {
    method: 'POST',
    body: {
      email: String(email || '').trim().toLowerCase(),
      password,
    },
  });
}

export function fetchCurrentUser(token) {
  return apiRequest('/auth/me', {
    method: 'GET',
    token,
  });
}

export function updateUserProfile(token, updates) {
  return apiRequest('/users/profile', {
    method: 'PATCH',
    token,
    body: updates,
  });
}

export function deleteUserAccount(token) {
  return apiRequest('/users/profile', {
    method: 'DELETE',
    token,
  });
}
