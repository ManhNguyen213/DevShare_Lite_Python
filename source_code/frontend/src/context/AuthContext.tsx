'use client';

/**
 * AuthContext
 * ============
 * Provides authentication state and actions (login, logout, register)
 * to the entire component tree via React Context.
 *
 * Usage:
 *   const { user, login, logout, isLoading } = useAuth();
 */

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  ReactNode,
} from 'react';
import { authApi, usersApi } from '@/lib/api';
import { authStorage } from '@/lib/auth';
import type { User, LoginResponse, RegisterResponse } from '@/types';

// ---- Context Shape -------------------------------------------------------

interface AuthContextType {
  /** Currently authenticated user, or null if not logged in. */
  user: User | null;
  /** True while checking initial auth state. */
  isLoading: boolean;
  /** True if user is authenticated. */
  isAuthenticated: boolean;
  /** Log in with username and password. Returns the user on success. */
  login: (username: string, password: string) => Promise<User>;
  /** Register a new account. */
  register: (
    username: string,
    email: string,
    password: string,
    passwordConfirm: string
  ) => Promise<User>;
  /** Log out and clear tokens. */
  logout: () => Promise<void>;
  /** Update the local user state (e.g., after profile edit). */
  setUser: (user: User | null) => void;
}

// ---- Create Context ------------------------------------------------------

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// ---- Provider Component --------------------------------------------------

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  /**
   * On initial mount, check if we have a stored access token.
   * If yes, fetch the current user's profile to restore auth state.
   */
  useEffect(() => {
    const initAuth = async () => {
      if (authStorage.isLoggedIn()) {
        try {
          const response = await usersApi.getMe();
          setUser(response.data);
        } catch {
          // Token might be expired or invalid — clear it
          authStorage.clearTokens();
        }
      }
      setIsLoading(false);
    };

    initAuth();
  }, []);

  /** Log in with username + password, store tokens, set user state. */
  const login = useCallback(async (username: string, password: string): Promise<User> => {
    const response = await authApi.login({ username, password });
    const { access, refresh, user: userData } = response.data as LoginResponse;
    authStorage.setTokens(access, refresh);
    setUser(userData);
    return userData;
  }, []);

  /** Register new user, store tokens, set user state. */
  const register = useCallback(async (
    username: string,
    email: string,
    password: string,
    passwordConfirm: string
  ): Promise<User> => {
    const response = await authApi.register({
      username,
      email,
      password,
      password_confirm: passwordConfirm,
    });
    const { tokens, user: userData } = response.data as RegisterResponse;
    authStorage.setTokens(tokens.access, tokens.refresh);
    setUser(userData);
    return userData;
  }, []);

  /** Log out — blacklist refresh token, clear storage, reset state. */
  const logout = useCallback(async (): Promise<void> => {
    const refreshToken = authStorage.getRefreshToken();
    if (refreshToken) {
      try {
        await authApi.logout(refreshToken);
      } catch {
        // Even if the API call fails, clear tokens locally
      }
    }
    authStorage.clearTokens();
    setUser(null);
  }, []);

  const value: AuthContextType = {
    user,
    isLoading,
    isAuthenticated: Boolean(user),
    login,
    register,
    logout,
    setUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// ---- Custom Hook ---------------------------------------------------------

/**
 * useAuth — hook to consume the AuthContext.
 * Must be used inside <AuthProvider>.
 */
export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
