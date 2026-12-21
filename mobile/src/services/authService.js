import { apiRequest } from './api';
import { getFileUploadObject } from '../utils/format';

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

export function updateUserProfile(token, updates = {}) {
  if (updates.imageUri) {
    const formData = new FormData();
    formData.append('image', getFileUploadObject(updates.imageUri, 'profile.jpg'));
    if (updates.name !== undefined) {
      formData.append('name', String(updates.name));
    }
    if (updates.email !== undefined) {
      formData.append('email', String(updates.email));
    }

    return apiRequest('/users/profile', {
      method: 'PATCH',
      token,
      body: formData,
    });
  }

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
