import { apiRequest } from './api';
import { getFileUploadObject } from '../utils/format';

export function recognizeFoodImage(token, imageUri) {
  const formData = new FormData();
  formData.append('image', getFileUploadObject(imageUri, 'food.jpg'));

  return apiRequest('/recognition/food', {
    method: 'POST',
    token,
    body: formData,
  });
}

export function recognizeMealImage(token, imageUri) {
  const formData = new FormData();
  formData.append('image', getFileUploadObject(imageUri, 'meal.jpg'));

  return apiRequest('/recognition/meal', {
    method: 'POST',
    token,
    body: formData,
  });
}

export function lookupBarcode(token, barcode) {
  const clean = encodeURIComponent(String(barcode || '').trim());
  return apiRequest(`/scans/barcode/${clean}`, {
    method: 'GET',
    token,
  });
}

export function createScanRecord(token, payload) {
  return apiRequest('/scans', {
    method: 'POST',
    token,
    body: payload,
  });
}

export function getUserScans(token) {
  return apiRequest('/scans', {
    method: 'GET',
    token,
  });
}

export function getScanById(token, scanId) {
  return apiRequest(`/scans/${scanId}`, {
    method: 'GET',
    token,
  });
}

export function deleteScanRecord(token, scanId) {
  return apiRequest(`/scans/${scanId}`, {
    method: 'DELETE',
    token,
  });
}
