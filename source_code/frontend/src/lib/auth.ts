/**
 * Auth token utilities
 * Handles storing and retrieving JWT tokens from localStorage.
 * All storage is wrapped in try/catch for SSR compatibility
 * (localStorage is not available during server-side rendering).
 */

const ACCESS_TOKEN_KEY = 'devshare_access';
const REFRESH_TOKEN_KEY = 'devshare_refresh';

/** Check if we're running in the browser (not SSR). */
const isBrowser = typeof window !== 'undefined';

export const authStorage = {
  /** Save both tokens to localStorage. */
  setTokens(access: string, refresh: string): void {
    if (!isBrowser) return;
    localStorage.setItem(ACCESS_TOKEN_KEY, access);
    localStorage.setItem(REFRESH_TOKEN_KEY, refresh);
  },

  /** Get the stored access token. */
  getAccessToken(): string | null {
    if (!isBrowser) return null;
    return localStorage.getItem(ACCESS_TOKEN_KEY);
  },

  /** Get the stored refresh token. */
  getRefreshToken(): string | null {
    if (!isBrowser) return null;
    return localStorage.getItem(REFRESH_TOKEN_KEY);
  },

  /** Clear all stored tokens (on logout). */
  clearTokens(): void {
    if (!isBrowser) return;
    localStorage.removeItem(ACCESS_TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
  },

  /** Check if user has an access token (i.e., is logged in). */
  isLoggedIn(): boolean {
    return Boolean(this.getAccessToken());
  },
};
