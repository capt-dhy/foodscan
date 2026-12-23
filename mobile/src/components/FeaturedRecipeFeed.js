import React, { useCallback, useEffect, useState } from 'react';
import { router } from 'expo-router';
import { useAuth } from '../context/AuthContext';
import { getFeaturedRecipes } from '../services/recipeService';
import RecipeCard from './RecipeCard';
import RecipeStatus from './RecipeStatus';

export default function FeaturedRecipeFeed() {
  const { token, handleUnauthorized } = useAuth();
  const [status, setStatus] = useState('loading');
  const [message, setMessage] = useState('');
  const [recipe, setRecipe] = useState(null);

  const loadRecipe = useCallback(async () => {
    if (!token) {
      setStatus('error');
      setMessage('Sign in to discover featured recipes.');
      return;
    }

    setStatus('loading');
    setMessage('');
    try {
      const response = await getFeaturedRecipes(token);
      const foundRecipe = response?.data?.recipes?.[0];
      if (!foundRecipe) {
        setRecipe(null);
        setStatus('empty');
        setMessage('No featured recipe is available right now.');
        return;
      }
      setRecipe(foundRecipe);
      setStatus('ready');
    } catch (error) {
      if (await handleUnauthorized(error)) return;
      setStatus('error');
      setMessage(error?.message || 'We could not load a featured recipe.');
    }
  }, [handleUnauthorized, token]);

  useEffect(() => {
    loadRecipe();
  }, [loadRecipe]);

  if (status === 'ready') {
    return (
      <RecipeCard
        recipe={recipe}
        onPress={() =>
          router.push({
            pathname: '/recipe-details',
            params: { id: recipe.id },
          })
        }
      />
    );
  }

  return (
    <RecipeStatus
      type={status}
      title={status === 'error' ? 'Featured recipe unavailable' : 'No featured recipe'}
      message={message}
      onRetry={loadRecipe}
    />
  );
}
