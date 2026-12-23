import { apiRequest } from './api';
import { getFileUploadObject } from '../utils/format';

let latestDiscoveryResponse = null;

export function searchRecipes(token, query, cuisine) {
  const search = String(query || '').trim();
  const selectedCuisine = String(cuisine || '').trim();
  const params = [];
  if (search) params.push(`q=${encodeURIComponent(search)}`);
  if (selectedCuisine) {
    params.push(`cuisine=${encodeURIComponent(selectedCuisine)}`);
  }
  return apiRequest(`/recipes/search?${params.join('&')}`, { token });
}

export function getFeaturedRecipes(token) {
  return apiRequest('/recipes/featured', { token });
}

export function getRecipeFeed(token, { cuisines = [], limit = 12 } = {}) {
  const params = [];
  const selectedCuisines = Array.isArray(cuisines)
    ? cuisines.map((cuisine) => String(cuisine).trim()).filter(Boolean)
    : [];

  if (selectedCuisines.length) {
    params.push(`cuisines=${encodeURIComponent(selectedCuisines.join(','))}`);
  }
  if (Number.isFinite(limit) && limit > 0) {
    params.push(`limit=${encodeURIComponent(String(limit))}`);
  }

  const query = params.length ? `?${params.join('&')}` : '';
  return apiRequest(`/recipes/feed${query}`, { token });
}

export function getRecipeById(token, recipeId) {
  const id = encodeURIComponent(String(recipeId || '').trim());
  if (!id) throw new Error('A recipe ID is required.');
  return apiRequest(`/recipes/${id}`, { token });
}

export function discoverRecipesFromImage(token, imageUri) {
  if (!imageUri) throw new Error('Choose or capture a dish photo first.');
  const formData = new FormData();
  formData.append('image', getFileUploadObject(imageUri, 'dish.jpg'));
  return apiRequest('/recipes/discover', {
    method: 'POST',
    token,
    body: formData,
  }).then((response) => {
    latestDiscoveryResponse = response;
    return response;
  });
}

export function getLatestDiscoveryResponse() {
  return latestDiscoveryResponse;
}

export const getRecipe = getRecipeById;
export const discoverRecipes = discoverRecipesFromImage;
