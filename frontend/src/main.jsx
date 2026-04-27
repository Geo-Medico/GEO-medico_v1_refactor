import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from 'react-query';
import './index.css';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import { I18nextProvider } from 'react-i18next';
import App from './App';
import { AuthProvider } from './context/AuthContext';
import i18n from './i18n';
import { GoogleOAuthProvider } from '@react-oauth/google';

// Build timestamp injected by vite.config.js — ensures every build produces
// a unique asset hash so browsers never serve stale cached bundles.
window.__BUILD_TIME__ = __BUILD_TIME__;

const queryClient = new QueryClient();

// Global safety net: blur any non-input focused element before a click resolves,
// so MUI's modal-manager never sets aria-hidden on an ancestor of a focused element.
document.addEventListener('mousedown', () => {
  const el = document.activeElement;
  if (!el || el === document.body || el === document.documentElement) return;
  const tag = el.tagName.toUpperCase();
  if (tag === 'INPUT' || tag === 'TEXTAREA' || el.isContentEditable) return;
  el.blur();
}, true);

const blurActive = () => { document.activeElement?.blur(); };

const theme = createTheme({
  palette: {
    primary: {
      main: '#1976d2',
    },
    secondary: {
      main: '#dc004e',
    },
  },
  typography: {
    h2: { fontSize: '1.75rem', '@media (min-width:600px)': { fontSize: '2.5rem' }, '@media (min-width:900px)': { fontSize: '3.75rem' } },
    h3: { fontSize: '1.4rem', '@media (min-width:600px)': { fontSize: '2rem' }, '@media (min-width:900px)': { fontSize: '3rem' } },
    h4: { fontSize: '1.25rem', '@media (min-width:600px)': { fontSize: '1.75rem' }, '@media (min-width:900px)': { fontSize: '2.125rem' } },
    h5: { fontSize: '1.1rem', '@media (min-width:600px)': { fontSize: '1.3rem' }, '@media (min-width:900px)': { fontSize: '1.5rem' } },
    h6: { fontSize: '0.95rem', '@media (min-width:600px)': { fontSize: '1.1rem' }, '@media (min-width:900px)': { fontSize: '1.25rem' } },
    body1: { fontSize: '0.875rem', '@media (min-width:600px)': { fontSize: '1rem' } },
    body2: { fontSize: '0.8rem', '@media (min-width:600px)': { fontSize: '0.875rem' } },
  },
  components: {
    MuiContainer: { defaultProps: { maxWidth: 'xl' } },
    MuiButton: {
      styleOverrides: {
        root: {
          minHeight: 44,
          '@media (min-width:600px)': { minHeight: 36 },
        },
      },
    },
    MuiIconButton: {
      styleOverrides: {
        root: {
          padding: 8,
        },
      },
    },
    MuiTableCell: {
      styleOverrides: {
        root: {
          '@media (max-width:599px)': {
            padding: '6px 8px',
            fontSize: '0.75rem',
          },
        },
      },
    },
    MuiDialog: {
      defaultProps: {
        PaperProps: {
          sx: {
            margin: { xs: 1, sm: 4 },
            maxHeight: { xs: 'calc(100% - 16px)', sm: 'calc(100% - 64px)' },
            width: { xs: 'calc(100% - 16px)', sm: undefined },
          },
        },
        // onEnter fires synchronously in the effects pass (child before parent),
        // before MUI's Modal useEffect sets aria-hidden — unlike onEntering which
        // fires after a setTimeout and is therefore too late.
        TransitionProps: {
          onEnter:   blurActive,
          onExiting: blurActive,
        },
      },
    },
    MuiSelect: {
      defaultProps: {
        onOpen:  () => { document.activeElement?.blur(); },
        onClose: () => { document.activeElement?.blur(); },
      },
    },
    MuiMenu: {
      defaultProps: {
        TransitionProps: {
          onEnter: blurActive,
          onExiting: blurActive,
        },
      },
    },
    MuiPopover: {
      defaultProps: {
        TransitionProps: {
          onEnter: blurActive,
          onExiting: blurActive,
        },
      },
    },
    MuiAutocomplete: {
      defaultProps: {
        componentsProps: {
          paper: {
            onMouseDown: (e) => e.preventDefault(),
          },
        },
      },
    },
    MuiDrawer: {
      defaultProps: {
        TransitionProps: {
          onEnter: blurActive,
          onExit:  blurActive,
        },
      },
    },
  },
});

ReactDOM.createRoot(document.getElementById('root')).render(
  <GoogleOAuthProvider clientId={import.meta.env.VITE_GOOGLE_CLIENT_ID || ''}>
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <ThemeProvider theme={theme}>
          <CssBaseline />
          <I18nextProvider i18n={i18n}>
            <AuthProvider>
              <App />
            </AuthProvider>
          </I18nextProvider>
        </ThemeProvider>
      </BrowserRouter>
    </QueryClientProvider>
  </React.StrictMode>
  </GoogleOAuthProvider>
);
