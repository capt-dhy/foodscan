export function formatNumber(value, decimals = 0) {
  const num = Number(value);
  if (!Number.isFinite(num)) return '0';
  if (decimals === 0) return String(Math.round(num));
  return Number(num.toFixed(decimals)).toString();
}

export function formatCalories(value) {
  if (value === null || value === undefined) return '—';
  return `${formatNumber(value, 0)} kcal`;
}

export function formatGrams(value, decimals = 1) {
  if (value === null || value === undefined) return '—';
  const num = Number(value);
  if (!Number.isFinite(num)) return '—';
  const rounded = Number(num.toFixed(decimals));
  return `${rounded}g`;
}

export function formatMilligrams(value) {
  if (value === null || value === undefined) return '—';
  return `${formatNumber(value, 0)} mg`;
}

export function getGreeting(date = new Date()) {
  const hour = date.getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export function getFirstName(fullName) {
  if (!fullName || typeof fullName !== 'string') return 'there';
  const trimmed = fullName.trim();
  if (!trimmed) return 'there';
  return trimmed.split(/\s+/)[0];
}

export function getInitials(fullName, email) {
  const source = (fullName || email || 'U').trim();
  const parts = source.split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export function formatHistoryDate(isoString) {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';

  const months = [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
  ];
  const month = months[date.getMonth()];
  const day = date.getDate();
  const year = date.getFullYear();

  let hours = date.getHours();
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const ampm = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12 || 12;

  return `${month} ${day}, ${year} • ${hours}:${minutes} ${ampm}`;
}

export function formatShortDate(isoString) {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  const now = new Date();
  const isToday =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();
  if (isToday) return 'Today';

  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const isYesterday =
    date.getFullYear() === yesterday.getFullYear() &&
    date.getMonth() === yesterday.getMonth() &&
    date.getDate() === yesterday.getDate();
  if (isYesterday) return 'Yesterday';

  const months = [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
  ];
  return `${months[date.getMonth()]} ${date.getDate()}`;
}

export function isSameDay(isoString, refDate = new Date()) {
  if (!isoString) return false;
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return false;
  return (
    date.getFullYear() === refDate.getFullYear() &&
    date.getMonth() === refDate.getMonth() &&
    date.getDate() === refDate.getDate()
  );
}

export function sumNutritionFromMeals(meals = []) {
  return meals.reduce(
    (acc, meal) => {
      const n = meal?.totalNutrition || meal?.nutrition || {};
      acc.calories += Number(n.calories) || 0;
      acc.protein += Number(n.protein) || 0;
      acc.carbohydrates += Number(n.carbohydrates) || 0;
      acc.fat += Number(n.fat) || 0;
      acc.sugar += Number(n.sugar) || 0;
      acc.fiber += Number(n.fiber) || 0;
      acc.sodium += Number(n.sodium) || 0;
      return acc;
    },
    {
      calories: 0,
      protein: 0,
      carbohydrates: 0,
      fat: 0,
      sugar: 0,
      fiber: 0,
      sodium: 0,
    }
  );
}

export function computeDailyProgressScore(totals, goals) {
  const calGoal = Number(goals?.calories) || 2000;
  const proGoal = Number(goals?.protein) || 100;
  const carbGoal = Number(goals?.carbohydrates) || 250;
  const fatGoal = Number(goals?.fat) || 65;

  const hasData = (totals?.calories || 0) > 0;
  if (!hasData) {
    return { score: null, label: 'Log a meal to calculate', hasData: false };
  }

  const ratioScore = (val, goal) => {
    const ratio = (Number(val) || 0) / Math.max(goal, 1);
    if (ratio <= 1) return Math.min(1, ratio);
    return Math.max(0.2, 1 - (ratio - 1) * 0.7);
  };

  const weighted =
    ratioScore(totals.calories, calGoal) * 0.4 +
    ratioScore(totals.protein, proGoal) * 0.25 +
    ratioScore(totals.carbohydrates, carbGoal) * 0.2 +
    ratioScore(totals.fat, fatGoal) * 0.15;

  const score = Math.max(10, Math.min(100, Math.round(weighted * 100)));
  let label = 'Getting started';
  if (score >= 85) label = 'Excellent balance!';
  else if (score >= 70) label = 'On a great track';
  else if (score >= 50) label = 'Good progress';

  return { score, label, hasData: true };
}

export function normalizeEmptyNutrition() {
  return {
    calories: 0,
    protein: 0,
    carbohydrates: 0,
    fat: 0,
    sugar: 0,
    fiber: 0,
    sodium: 0,
  };
}

export const NUTRITION_FIELDS = [
  'calories',
  'protein',
  'carbohydrates',
  'fat',
  'sugar',
  'fiber',
  'sodium',
];

export function hasKnownNutrition(nutrition, source = 'manual') {
  if (!nutrition || typeof nutrition !== 'object') return false;
  const numericValues = NUTRITION_FIELDS.map((field) => nutrition[field]).filter(
    (val) => val !== null && val !== undefined && Number.isFinite(Number(val))
  );

  if (numericValues.length === 0) return false;

  // AI recognition does not return nutrition and MongoDB defaults missing fields to 0.
  // Treat AI records with all-zero values as unavailable unless positive nutrition was entered.
  if (source === 'ai') {
    return numericValues.some((val) => Number(val) > 0);
  }

  return true;
}

export function parseOptionalNutritionInput(raw) {
  if (raw === null || raw === undefined) return null;
  const trimmed = String(raw).trim();
  if (!trimmed) return null;
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed) || parsed < 0) return null;
  return Number(parsed.toFixed(2));
}

export function parseManualNutrition(rawMap = {}) {
  const parsed = {};
  let hasAny = false;

  for (const field of NUTRITION_FIELDS) {
    const val = parseOptionalNutritionInput(rawMap[field]);
    if (val !== null) {
      hasAny = true;
    }
    parsed[field] = val;
  }

  return hasAny ? parsed : null;
}

export function sanitizeNutritionObject(raw = {}) {
  const result = {};
  for (const field of NUTRITION_FIELDS) {
    const val = Number(raw?.[field]);
    result[field] = Number.isFinite(val) && val >= 0 ? Number(val.toFixed(2)) : 0;
  }
  return result;
}

export function getSourceMeta(source) {
  switch (source) {
    case 'open_food_facts':
      return {
        label: 'Verified DB · Open Food Facts',
        shortLabel: 'Open Food Facts',
        tone: 'verified',
      };
    case 'ai':
      return {
        label: 'AI Recognition Estimate',
        shortLabel: 'AI Estimate',
        tone: 'ai',
      };
    default:
      return {
        label: 'Manual Entry',
        shortLabel: 'Manual',
        tone: 'manual',
      };
  }
}

export function getMealTypeLabel(mealType) {
  const map = {
    breakfast: 'Breakfast',
    lunch: 'Lunch',
    dinner: 'Dinner',
    snack: 'Snack',
    other: 'Other',
  };
  return map[mealType] || 'Meal';
}

export function getDailyTip(date = new Date(), tips = []) {
  if (!tips.length) return null;
  const dayOfYear = Math.floor(
    (date - new Date(date.getFullYear(), 0, 0)) / 86400000
  );
  return tips[dayOfYear % tips.length];
}

export function formatConfidence(confidence) {
  const val = Number(confidence);
  if (!Number.isFinite(val)) return null;
  const pct = val <= 1 ? Math.round(val * 100) : Math.round(val);
  return Math.max(0, Math.min(100, pct));
}

export function isValidRemoteImage(uri) {
  return (
    typeof uri === 'string' &&
    (uri.startsWith('http://') ||
      uri.startsWith('https://') ||
      uri.startsWith('file://') ||
      uri.startsWith('content://') ||
      uri.startsWith('data:image/'))
  );
}

export function getFileUploadObject(uri, fallbackName = 'food.jpg') {
  const cleanUri = uri || '';
  const match = cleanUri.match(/\.([a-zA-Z0-9]+)(?:\?|$)/);
  let ext = match ? match[1].toLowerCase() : 'jpg';
  if (ext === 'jpeg') ext = 'jpg';

  let type = 'image/jpeg';
  if (ext === 'png') type = 'image/png';
  else if (ext === 'webp') type = 'image/webp';
  else ext = 'jpg';

  return {
    uri: cleanUri,
    name: fallbackName.endsWith(`.${ext}`) ? fallbackName : `foodscan.${ext}`,
    type,
  };
}
