// src/theme.js
import { createTheme } from '@mui/material/styles';
import { colors, typography } from './tokens';

const darkTheme = createTheme({
  palette: {
    mode: 'dark',
    primary: colors.primary,
    secondary: colors.secondary,
    background: colors.background,
    text: colors.text,
  },
  typography,
  components: {
    MuiAppBar: {
      styleOverrides: {
        root: {
          backgroundColor: '#1a1a1a',
          backgroundImage: 'none',
          boxShadow: '0 1px 3px rgba(0,0,0,0.12)',
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          backgroundColor: colors.background.paper,
          backgroundImage: 'none',
          border: '1px solid #333',
          '&:hover': {
            borderColor: colors.primary.main,
          },
        },
      },
    },
    MuiButton: {
      styleOverrides: {
        contained: {
          background: `linear-gradient(45deg, ${colors.primary.main}, ${colors.primary.light})`,
          fontWeight: 600,
          '&:hover': {
            background: `linear-gradient(45deg, ${colors.primary.dark}, ${colors.primary.light})`,
          },
        },
        outlined: {
          borderColor: colors.primary.main,
          color: colors.primary.main,
          '&:hover': {
            borderColor: colors.primary.light,
            backgroundColor: 'rgba(124, 77, 255, 0.08)',
          },
        },
      },
    },
  },
});

export default darkTheme;
