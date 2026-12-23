import { apiRequest } from './api';
import { getFileUploadObject } from '../utils/format';

let latestDiscoveryResponse = null;

/** Recipe routes are expected from the backend contract; this checkout has no recipe module yet. */
export function searchRecipes(token, query, cuisine) {
  const q = encodeURIComponent(String(query || '').trim());
  const cuisineParam = cuisine ? `&cuisine=${encodeURIComponent(String(cuisine).trim())}` : '';
  return apiRequest(`/recipes/search?q=${q}${cuisineParam}`, { token });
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
