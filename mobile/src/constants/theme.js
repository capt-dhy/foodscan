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

export const DEFAULT_SETTINGS = {
  notificationsEnabled: true,
  useFlashByDefault: false,
};

export const CUISINE_OPTIONS = [
  'Nigerian',
  'West African',
  'East African',
  'North African',
  'Moroccan',
  'Egyptian',
  'Italian',
  'Asian',
  'Chinese',
  'Indian',
  'Japanese',
  'Mexican',
  'American',
  'British',
  'French',
  'Mediterranean',
];

// Kept aligned with backend-node validators/feedback.validator.js enum
export const FEEDBACK_TYPES = [
  { key: 'wrong_recognition', label: 'Wrong Dish Match' },
  { key: 'missing_product', label: 'Missing Recipe' },
  { key: 'incorrect_nutrition', label: 'Inaccurate Details' },
  { key: 'bug_report', label: 'Bug Report' },
  { key: 'suggestion', label: 'Suggestion' },
  { key: 'other', label: 'Other' },
];
