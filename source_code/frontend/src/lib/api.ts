/**
 * Axios API client for DevShare Lite
 * =====================================
 * Configured with:
 *  - Base URL from NEXT_PUBLIC_API_URL environment variable
 *  - Request interceptor: attaches JWT access token to every request
 *  - Response interceptor: auto-refreshes token on 401, retries the request
 */

import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import { authStorage } from './auth';

// Base URL of the Django REST API
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000, // 10 second request timeout
});

// ---- Request Interceptor ------------------------------------------------
// Attach the JWT access token to every outgoing request
api.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = authStorage.getAccessToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// ---- Response Interceptor -----------------------------------------------
// If we get a 401 (Unauthorized), try to refresh the token once.
// If refresh fails, clear tokens and redirect to login.
let isRefreshing = false;
let failedQueue: Array<{
  resolve: (value: string) => void;
  reject: (reason: unknown) => void;
}> = [];

/** Process the queue of requests that were waiting for a token refresh. */
const processQueue = (error: unknown, token: string | null = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token!);
    }
  });
  failedQueue = [];
};

api.interceptors.response.use(
  // Successful responses pass through
  (response) => response,

  async (error: AxiosError) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean };

    // Only intercept 401 errors that haven't already been retried
    if (error.response?.status === 401 && !originalRequest._retry) {
      if (isRefreshing) {
        // If a refresh is already in progress, queue this request
        return new Promise<string>((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then((token) => {
            originalRequest.headers.Authorization = `Bearer ${token}`;
            return api(originalRequest);
          })
          .catch((err) => Promise.reject(err));
      }

      originalRequest._retry = true;
      isRefreshing = true;

      const refreshToken = authStorage.getRefreshToken();

      if (!refreshToken) {
        // No refresh token — user must log in again
        authStorage.clearTokens();
        isRefreshing = false;
        return Promise.reject(error);
      }

      try {
        // Attempt to get a new access token
        const response = await axios.post<{ access: string; refresh: string }>(
          `${API_BASE_URL}/api/auth/token/refresh/`,
          { refresh: refreshToken }
        );

        const { access, refresh } = response.data;
        authStorage.setTokens(access, refresh);

        // Update Authorization header for the retry
        originalRequest.headers.Authorization = `Bearer ${access}`;

        processQueue(null, access);
        isRefreshing = false;

        return api(originalRequest);
      } catch (refreshError) {
        // Refresh failed — log out the user
        processQueue(refreshError, null);
        authStorage.clearTokens();
        isRefreshing = false;

        // Redirect to login page (client-side only)
        if (typeof window !== 'undefined') {
          window.location.href = '/login';
        }

        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

export default api;

// ---- Typed API functions -------------------------------------------------

import type {
  LoginResponse,
  RegisterResponse,
  PostListItem,
  PostDetail,
  PostFormData,
  Comment,
  Tag,
  User,
  PaginatedResponse,
} from '@/types';

/** Auth endpoints */
export const authApi = {
  register: (data: { username: string; email: string; password: string; password_confirm: string }) =>
    api.post<RegisterResponse>('/api/auth/register/', data),

  login: (data: { username: string; password: string }) =>
    api.post<LoginResponse>('/api/auth/login/', data),

  logout: (refresh: string) =>
    api.post('/api/auth/logout/', { refresh }),

  refreshToken: (refresh: string) =>
    api.post<{ access: string; refresh: string }>('/api/auth/token/refresh/', { refresh }),
};

/** Post endpoints */
export const postsApi = {
  list: (params?: Record<string, string | number>) =>
    api.get<PaginatedResponse<PostListItem>>('/api/posts/', { params }),

  get: (slug: string) =>
    api.get<PostDetail>(`/api/posts/${slug}/`),

  create: (data: PostFormData) =>
    api.post<PostDetail>('/api/posts/', data),

  update: (slug: string, data: Partial<PostFormData>) =>
    api.patch<PostDetail>(`/api/posts/${slug}/`, data),

  delete: (slug: string) =>
    api.delete(`/api/posts/${slug}/`),
};

/** Comment endpoints */
export const commentsApi = {
  list: (postSlug: string) =>
    api.get<PaginatedResponse<Comment>>(`/api/posts/${postSlug}/comments/`),

  create: (postSlug: string, data: { content: string; parent_id?: number }) =>
    api.post<Comment>(`/api/posts/${postSlug}/comments/`, data),

  update: (commentId: number, data: { content: string }) =>
    api.patch<Comment>(`/api/comments/${commentId}/`, data),

  delete: (commentId: number) =>
    api.delete(`/api/comments/${commentId}/`),
};

/** Tag endpoints */
export const tagsApi = {
  list: () => api.get<Tag[]>('/api/tags/'),
};

/** Vote endpoints */
export const votesApi = {
  /** Cast an upvote (+1) or downvote (-1) on a post */
  vote: (slug: string, value: 1 | -1) =>
    api.post<{ vote_score: number; user_vote: 1 | -1 }>(`/api/posts/${slug}/vote/`, { value }),

  /** Remove the current user's vote from a post */
  removeVote: (slug: string) =>
    api.delete<{ vote_score: number; user_vote: null }>(`/api/posts/${slug}/vote/`),
};

/** Bookmark endpoints */
export const bookmarksApi = {
  /** Add a post to the current user's bookmarks */
  add: (slug: string) =>
    api.post<{ is_bookmarked: boolean }>(`/api/posts/${slug}/bookmark/`),

  /** Remove a post from the current user's bookmarks */
  remove: (slug: string) =>
    api.delete<{ is_bookmarked: boolean }>(`/api/posts/${slug}/bookmark/`),

  /** List all bookmarked posts for the current user (paginated) */
  list: (params?: Record<string, string | number>) =>
    api.get<PaginatedResponse<{ id: number; post: PostListItem; created_at: string }>>('/api/bookmarks/', { params }),
};

/** User profile endpoints */
export const usersApi = {
  getProfile: (username: string) =>
    api.get<User>(`/api/users/${username}/`),

  getPosts: (username: string, params?: Record<string, string | number>) =>
    api.get<PaginatedResponse<PostListItem>>(`/api/users/${username}/posts/`, { params }),

  updateProfile: (data: { bio?: string; avatar_url?: string }) =>
    api.patch<User>('/api/users/me/', data),

  getMe: () =>
    api.get<User>('/api/users/me/'),
};
