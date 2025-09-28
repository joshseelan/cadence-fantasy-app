import { colors } from './colors';

export const theme = {
  colors,
  
  // Typography
  fonts: {
    heading: 'System',
    body: 'System',
    mono: 'Courier',
  },
  
  fontSizes: {
    xs: 12,
    sm: 14,
    md: 16,
    lg: 18,
    xl: 20,
    '2xl': 24,
    '3xl': 30,
    '4xl': 36,
  },
  
  // Spacing
  space: {
    1: 4,
    2: 8,
    3: 12,
    4: 16,
    5: 20,
    6: 24,
    8: 32,
    10: 40,
    12: 48,
    16: 64,
    20: 80,
  },
  
  // Border radius
  radii: {
    none: 0,
    sm: 4,
    md: 8,
    lg: 12,
    xl: 16,
    '2xl': 24,
    full: 9999,
  },
  
  // Shadows
  shadows: {
    sm: '0 1px 2px rgba(0, 0, 0, 0.05)',
    md: '0 4px 6px rgba(0, 0, 0, 0.1)',
    lg: '0 10px 15px rgba(0, 0, 0, 0.1)',
    xl: '0 20px 25px rgba(0, 0, 0, 0.1)',
    purple: '0 0 20px rgba(139, 92, 246, 0.3)',
    purpleGlow: '0 0 30px rgba(139, 92, 246, 0.5)',
  },
  
  // Glass-morphism styles
  glass: {
    background: 'rgba(255, 255, 255, 0.1)',
    border: '1px solid rgba(255, 255, 255, 0.2)',
    backdropFilter: 'blur(10px)',
  },
  
  // Component variants
  components: {
    Card: {
      backgroundColor: colors.glassDark,
      borderColor: colors.gray700,
      borderWidth: 1,
      borderRadius: 12,
      shadowColor: colors.purple,
      shadowOffset: { width: 0, height: 0 },
      shadowOpacity: 0.3,
      shadowRadius: 10,
    },
    
    Button: {
      primary: {
        backgroundColor: colors.purple,
        color: colors.white,
        borderRadius: 8,
        paddingVertical: 12,
        paddingHorizontal: 24,
      },
      secondary: {
        backgroundColor: 'transparent',
        borderColor: colors.purple,
        borderWidth: 1,
        color: colors.purple,
        borderRadius: 8,
        paddingVertical: 12,
        paddingHorizontal: 24,
      },
    },
  },
};