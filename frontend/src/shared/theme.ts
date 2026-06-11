/**
 * ExpressVPN-inspired ClinicalRx design tokens.
 *
 * The palette mirrors a modern desktop app: light gray background,
 * pure white surfaces, teal accents for active states, red for primary actions.
 */

export const Theme = {
  colors: {
    brandRed: '#DA3B30',
    brandRedDark: '#B92D25',
    brandRedSoft: '#FBE1DC',

    forest: '#1E8C6E', // Teal
    forestDark: '#15664F',
    forestDeep: '#0D4031',
    forestSoft: '#E8F5F0', // Teal Light

    mint: '#BFE7D0',
    mintLight: '#E8F5F0',

    cream: '#F5F5F5',
    creamSoft: '#FFFFFF',
    sand: '#E5E7EB',

    primary: '#DA3B30',
    primaryDark: '#B92D25',
    primaryLight: '#FBE1DC',
    primaryGradient: ['#FF8C69', '#DA3B30'] as [string, string],
    primaryGradientSoft: ['#F7C6B9', '#F05B49'] as [string, string],

    connectGradient: ['#1E8C6E', '#15664F'] as [string, string],
    sidebarGradient: ['#FFFFFF', '#FFFFFF'] as [string, string], // Solid white
    warmGradient: ['#FF8C69', '#DA3B30'] as [string, string], // Header gradient

    success: '#1E8C6E',
    successLight: '#E8F5F0',
    successDark: '#15664F',

    warning: '#D97706',
    warningLight: '#FEF3C7',
    warningDark: '#B45309',

    error: '#DA3B30',
    errorLight: '#FEE2E2',
    errorDark: '#B91C1C',

    info: '#0EA5E9',
    infoLight: '#E0F2FE',

    background: '#F9F9F6', // Warmer off-white main background
    surface: '#FFFFFF',    // Pure white cards
    surfaceWarm: '#F9FAFB',
    border: '#E5E7EB',     // Card borders
    borderLight: '#F3F4F6', // Inner borders

    text: {
      main: '#2D2D2D',
      secondary: '#6B7280',
      muted: '#9CA3AF',
      light: '#D1D5DB',
      onPrimary: '#FFFFFF',
      onDark: '#F9FAFB',
    },
  },

  shadows: {
    soft: {
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.05,
      shadowRadius: 8,
      elevation: 2,
    },
    medium: {
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.06,
      shadowRadius: 12,
      elevation: 4,
    },
    strong: {
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 16 },
      shadowOpacity: 0.12,
      shadowRadius: 32,
      elevation: 8,
    },
    redGlow: {
      shadowColor: '#DA3B30',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.24,
      shadowRadius: 24,
      elevation: 6,
    },
    greenGlow: {
      shadowColor: '#1E8C6E',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.2,
      shadowRadius: 24,
      elevation: 6,
    },
  },

  radius: {
    sm: 6,
    md: 8,
    lg: 12,
    xl: 16,
    xxl: 24,
    full: 9999,
  },
  
  fonts: {
    main: '"Outfit", system-ui, -apple-system, sans-serif',
    heading: '"Outfit", system-ui, -apple-system, sans-serif',
    mono: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace',
  },
};
