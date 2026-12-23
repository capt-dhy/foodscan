import * as recipesService from "./recipes.service.js";
import { recipeFeedSchema, recipeSearchSchema } from "./recipes.validator.js";

export const getRecipeFeed = async (req, res, next) => {
  try {
    const validation = recipeFeedSchema.safeParse(req.query);
    if (!validation.success) throw validation.error;
    const cuisines = validation.data.cuisines
      ? validation.data.cuisines.split(",").map((value) => value.trim()).filter(Boolean)
      : [];
    const recipes = await recipesService.getRecipeFeed({ cuisines, limit: validation.data.limit });
    res.status(200).json({ success: true, data: { recipes, total: recipes.length } });
  } catch (error) {
    next(error);
  }
};

export const discoverRecipes = async (req, res, next) => {
  try {
    if (!req.file) {
      const error = new Error("Food image is required.");
      error.statusCode = 400;
      throw error;
    }

    const data = await recipesService.discoverRecipes(req.file);
    res.status(200).json({
      success: true,
      message: "Recipe discovery completed.",
      data
    });
  } catch (error) {
    next(error);
  }
};

export const searchRecipes = async (req, res, next) => {
  try {
    const validation = recipeSearchSchema.safeParse(req.query);
    if (!validation.success) {
      throw validation.error;
    }

    const data = await recipesService.searchRecipes(
      validation.data.q,
      validation.data.cuisine,
      {
        country: validation.data.country,
        diet: validation.data.diet
      }
    );
    res.status(200).json({
      success: true,
      data
    });
  } catch (error) {
    next(error);
  }
};

export const getProviders = async (req, res, next) => {
  try {
    const providers = recipesService.getProviders();
    res.status(200).json({
      success: true,
      data: {
        providers,
        total: providers.length
      }
    });
  } catch (error) {
    next(error);
  }
};

export const getFeaturedRecipe = async (req, res, next) => {
  try {
    const recipe = await recipesService.getFeaturedRecipe();
    res.status(200).json({
      success: true,
      data: {
        recipes: [recipe],
        total: 1
      }
    });
  } catch (error) {
    next(error);
  }
};

export const getRecipe = async (req, res, next) => {
  try {
    const recipe = await recipesService.getRecipe(req.params.id);
    res.status(200).json({
      success: true,
      data: recipe
    });
  } catch (error) {
    next(error);
  }
};
