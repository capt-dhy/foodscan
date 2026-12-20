export const COLORS = {
  primary: '#16A34A',
  primaryDark: '#15803D',
  primaryLight: '#DCFCE7',
  primarySoft: '#F0FDF4',
  primaryBorder: '#BBF7D0',

  white: '#FFFFFF',
  background: '#F7FAF8',
  surface: '#FFFFFF',
  surfaceMuted: '#F3F6F4',
  surfaceInput: '#F5F7F6',

  text: '#111827',
  textSecondary: '#4B5563',
  textMuted: '#6B7280',
  textSubtle: '#9CA3AF',

  border: '#E5E7EB',
  borderLight: '#EEF2F0',

  protein: '#2563EB',
  proteinSoft: '#EFF6FF',
  carbs: '#16A34A',
  carbsSoft: '#F0FDF4',
  fat: '#F59E0B',
  fatSoft: '#FFFBEB',
  sugar: '#EC4899',
  fiber: '#0D9488',
  sodium: '#6366F1',

  warning: '#D97706',
  warningSoft: '#FEF3C7',
  warningBorder: '#FDE68A',

  error: '#DC2626',
  errorSoft: '#FEF2F2',
  errorBorder: '#FECACA',

  info: '#0284C7',
  infoSoft: '#E0F2FE',
  infoBorder: '#BAE6FD',

  overlay: 'rgba(15, 23, 42, 0.55)',
  cameraBg: '#0B120E',
};

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  base: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
  xxxl: 40,
};

export const RADIUS = {
  xs: 6,
  sm: 10,
  md: 14,
  lg: 18,
  xl: 24,
  pill: 999,
};

export const SHADOWS = {
  card: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  elevated: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.09,
    shadowRadius: 16,
    elevation: 5,
  },
  fab: {
    shadowColor: '#16A34A',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 8,
  },
};

export const DEFAULT_GOALS = {
  calories: 2000,
  protein: 100,
  carbohydrates: 250,
  fat: 65,
};

export const DEFAULT_SETTINGS = {
  notificationsEnabled: true,
  autoSaveScans: true,
  useFlashByDefault: false,
  servingUnit: 'g',
};

export const MEAL_TYPES = [
  { key: 'breakfast', label: 'Breakfast', icon: 'sunny-outline' },
  { key: 'lunch', label: 'Lunch', icon: 'restaurant-outline' },
  { key: 'dinner', label: 'Dinner', icon: 'moon-outline' },
  { key: 'snack', label: 'Snack', icon: 'nutrition-outline' },
  { key: 'other', label: 'Other', icon: 'ellipsis-horizontal-outline' },
];

export const FEEDBACK_TYPES = [
  { key: 'incorrect_nutrition', label: 'Incorrect Nutrition' },
  { key: 'wrong_recognition', label: 'Wrong Recognition' },
  { key: 'missing_product', label: 'Missing Product' },
  { key: 'bug_report', label: 'Bug Report' },
  { key: 'suggestion', label: 'Suggestion' },
  { key: 'other', label: 'Other' },
];

export const HEALTHY_TIPS = [
  {
    id: 'tip-1',
    title: 'Color Your Plate',
    body: 'Add at least two colorful fruits or vegetables to your meals today for extra fiber and micronutrients.',
    category: 'Balance',
    icon: 'leaf-outline',
  },
  {
    id: 'tip-2',
    title: 'Prioritize Protein Early',
    body: 'Starting your day with a protein-rich breakfast supports steady energy and reduces midday cravings.',
    category: 'Energy',
    icon: 'fitness-outline',
  },
  {
    id: 'tip-3',
    title: 'Read Per-100g Labels',
    body: 'When scanning barcodes, check serving sizes — packaged snacks often contain more than one serving.',
    category: 'Smart Scanning',
    icon: 'barcode-outline',
  },
  {
    id: 'tip-4',
    title: 'Stay Hydrated',
    body: 'Drinking a glass of water before meals supports digestion and helps recognize natural fullness cues.',
    category: 'Hydration',
    icon: 'water-outline',
  },
];
