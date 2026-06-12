/**
 * TypeScript type definitions for DevShare Lite
 * Central location for all shared interfaces used across the app.
 */

// ---- User ----------------------------------------------------------------

export interface User {
  id: number;
  username: string;
  email: string;
  bio: string;
  avatar_url: string;
  post_count: number;
  date_joined: string;
}

// ---- Auth ----------------------------------------------------------------

export interface AuthTokens {
  access: string;
  refresh: string;
}

export interface LoginResponse {
  access: string;
  refresh: string;
  user: User;
}

export interface RegisterResponse {
  message: string;
  user: User;
  tokens: AuthTokens;
}

// ---- Tag -----------------------------------------------------------------

export interface Tag {
  id: number;
  name: string;
  slug: string;
}

// ---- Post ----------------------------------------------------------------

export type PostStatus = 'draft' | 'published';

export interface PostAuthor {
  id: number;
  username: string;
  avatar_url: string;
}

/** Lightweight post for list/feed views */
export interface PostListItem {
  id: number;
  slug: string;
  title: string;
  excerpt: string;
  author: PostAuthor;
  tags: Tag[];
  status: PostStatus;
  comment_count: number;
  vote_score: number;
  user_vote: 1 | -1 | null;
  is_bookmarked: boolean;
  created_at: string;
  updated_at: string;
}

/** Full post detail with Markdown content */
export interface PostDetail extends PostListItem {
  content: string;
}

/** Payload for creating/updating a post */
export interface PostFormData {
  title: string;
  content: string;
  status: PostStatus;
  tag_names: string[];
}

// ---- Comments ------------------------------------------------------------

export interface CommentAuthor {
  id: number;
  username: string;
  avatar_url: string;
}

export interface CommentReply {
  id: number;
  author: CommentAuthor;
  content: string;
  created_at: string;
  updated_at: string;
}

export interface Comment {
  id: number;
  author: CommentAuthor;
  content: string;
  replies: CommentReply[];
  created_at: string;
  updated_at: string;
}

// ---- Pagination ----------------------------------------------------------

/** Standard DRF paginated response shape */
export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

// ---- API Error -----------------------------------------------------------

export interface ApiError {
  detail?: string;
  [key: string]: string | string[] | undefined;
}
