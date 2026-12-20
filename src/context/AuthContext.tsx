import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import {
  createDemoSession,
  getCurrentUser,
  loginAccount,
  logoutAccount,
  registerCustomer,
  setApiToken,
  verifyMfaChallenge,
} from '../api/client';
import { LOGIN_DISABLED } from '../config';
import type { User } from '../types/banking';

interface LoginOutcome {
  mfaRequired: boolean;
  challengeId?: string;
  verificationPreviewCode?: string;
  email?: string;
}

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<LoginOutcome>;
  verifyMfa: (challengeId: string, code: string) => Promise<void>;
  register: (data: {
    full_name: string;
    email: string;
    phone: string;
    password: string;
    enable_mfa: boolean;
  }) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  setUserDirect: (user: User) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(LOGIN_DISABLED);

  const applySession = (nextToken: string, nextUser: User) => {
    setApiToken(nextToken);
    setToken(nextToken);
    setUser(nextUser);
  };

  useEffect(() => {
    if (!LOGIN_DISABLED || user) {
      setLoading(false);
      return;
    }

    createDemoSession()
      .then((res) => applySession(res.token, res.user))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user]);

  const login = async (email: string, password: string): Promise<LoginOutcome> => {
    const res = await loginAccount({ email, password });
    if (res.mfaRequired) {
      return {
        mfaRequired: true,
        challengeId: res.challengeId,
        verificationPreviewCode: res.verificationPreviewCode,
        email: res.email,
      };
    }
    if (res.token && res.user) {
      applySession(res.token, res.user);
    }
    return { mfaRequired: false };
  };

  const verifyMfa = async (challengeId: string, code: string) => {
    const res = await verifyMfaChallenge({ challengeId, code });
    applySession(res.token, res.user);
  };

  const register = async (data: {
    full_name: string;
    email: string;
    phone: string;
    password: string;
    enable_mfa: boolean;
  }) => {
    const res = await registerCustomer(data);
    applySession(res.token, res.user);
  };

  const logout = async () => {
    await logoutAccount();
    setApiToken(null);
    setToken(null);
    setUser(null);
  };

  const refreshUser = async () => {
    if (!token) return;
    const res = await getCurrentUser();
    setUser(res.user);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        verifyMfa,
        register,
        logout,
        refreshUser,
        setUserDirect: setUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
