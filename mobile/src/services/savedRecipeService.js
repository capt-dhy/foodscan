import { apiRequest } from './api';

export function getSavedRecipes(token) {
  return apiRequest('/saved-recipes', { token });
}

export function saveRecipe(token, recipe) {
  return apiRequest('/saved-recipes', {
    method: 'POST',
    token,
    body: {
      recipeId: recipe.id || recipe.recipeId,
      provider: recipe.provider || 'themealdb',
      title: recipe.title,
      imageUrl: recipe.imageUrl || recipe.image || null,
      cuisine: recipe.cuisine || null,
      category: recipe.category || null,
      sourceUrl: recipe.source?.url || recipe.sourceUrl || null,
    },
  });
}

export function removeSavedRecipe(token, recipeId) {
  return apiRequest(`/saved-recipes/${encodeURIComponent(recipeId)}`, {
    method: 'DELETE',
    token,
  });
}
