import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from 'react-query';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import { I18nextProvider } from 'react-i18next';
import App from './App';
import { AuthProvider } from './context/AuthContext';
import i18n from './i18n';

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
    h4: { fontSize: '1.5rem', '@media (min-width:600px)': { fontSize: '2.125rem' } },
    h5: { fontSize: '1.2rem', '@media (min-width:600px)': { fontSize: '1.5rem' } },
    h6: { fontSize: '1rem', '@media (min-width:600px)': { fontSize: '1.25rem' } },
  },
  components: {
    MuiContainer: { defaultProps: { maxWidth: 'xl' } },
    MuiSelect: {
      defaultProps: {
        onOpen:  () => { document.activeElement?.blur(); },
        onClose: () => { document.activeElement?.blur(); },
      },
    },
    MuiDialog: {
      defaultProps: {
        // onEnter fires synchronously in the effects pass (child before parent),
        // before MUI's Modal useEffect sets aria-hidden — unlike onEntering which
        // fires after a setTimeout and is therefore too late.
        TransitionProps: {
          onEnter:   blurActive,
          onExiting: blurActive,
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
);
