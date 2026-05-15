import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import * as SecureStore from 'expo-secure-store';
import { loginWithPassword, verifyOtp, User } from '../api/auth';

interface AuthState {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  /** Pending MFA token returned after password step */
  mfaToken: string | null;
  maskedPhone: string | null;
}

interface AuthContextValue extends AuthState {
  /** Step 1: submit email + password. Returns whether MFA is required. */
  login: (email: string, password: string, role?: string) => Promise<{ mfaRequired?: boolean; error?: string }>;
  /** Step 2: verify OTP code sent to phone/email */
  confirmOtp: (otp: string) => Promise<{ error?: string }>;
  logout: () => void;
  updateUser: (u: User) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AuthState>({
    user: null,
    token: null,
    isLoading: true,
    mfaToken: null,
    maskedPhone: null,
  });

  // ── Restore session from secure storage on app launch ───────────────────
  useEffect(() => {
    (async () => {
      try {
        const [token, userJson] = await Promise.all([
          SecureStore.getItemAsync('jwt_token'),
          SecureStore.getItemAsync('jwt_user'),
        ]);
        if (token && userJson) {
          setState((s) => ({ ...s, token, user: JSON.parse(userJson), isLoading: false }));
        } else {
          setState((s) => ({ ...s, isLoading: false }));
        }
      } catch {
        setState((s) => ({ ...s, isLoading: false }));
      }
    })();
  }, []);

  // ── Step 1: email + password ─────────────────────────────────────────────
  const login = useCallback(
    async (email: string, password: string, role = 'patient') => {
      try {
        const res = await loginWithPassword(email, password, role);
        if (res.mfaRequired && res.mfaToken) {
          setState((s) => ({
            ...s,
            mfaToken: res.mfaToken!,
            maskedPhone: res.maskedPhone || null,
          }));
          return { mfaRequired: true };
        }
        // Direct login path (fallback)
        if (res.token && res.user) {
          await _persistSession(res.token, res.user);
        }
        return {};
      } catch (e: any) {
        return { error: e.message || 'Login failed' };
      }
    },
    []
  );

  // ── Step 2: OTP verification ──────────────────────────────────────────────
  const confirmOtp = useCallback(
    async (otp: string) => {
      if (!state.mfaToken) return { error: 'No pending MFA session' };
      try {
        const { token, user } = await verifyOtp(state.mfaToken, otp);
        await _persistSession(token, user);
        setState((s) => ({ ...s, mfaToken: null, maskedPhone: null }));
        return {};
      } catch (e: any) {
        return { error: e.message || 'Invalid OTP' };
      }
    },
    [state.mfaToken]
  );

  // ── Logout ────────────────────────────────────────────────────────────────
  const logout = useCallback(async () => {
    await Promise.all([
      SecureStore.deleteItemAsync('jwt_token'),
      SecureStore.deleteItemAsync('jwt_user'),
    ]);
    setState({ user: null, token: null, isLoading: false, mfaToken: null, maskedPhone: null });
  }, []);

  const updateUser = useCallback((u: User) => {
    setState((s) => ({ ...s, user: u }));
    SecureStore.setItemAsync('jwt_user', JSON.stringify(u));
  }, []);

  // ── Internal helper ───────────────────────────────────────────────────────
  async function _persistSession(token: string, user: User) {
    await Promise.all([
      SecureStore.setItemAsync('jwt_token', token),
      SecureStore.setItemAsync('jwt_user', JSON.stringify(user)),
    ]);
    setState((s) => ({ ...s, token, user }));
  }

  const value = useMemo(
    () => ({ ...state, login, confirmOtp, logout, updateUser }),
    [state, login, confirmOtp, logout, updateUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
