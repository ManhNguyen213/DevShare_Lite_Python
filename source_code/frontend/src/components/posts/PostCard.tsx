/**
 * PostCard Component
 * ===================
 * Displays a post summary in the feed/list view.
 * Shows title, excerpt, author, tags, status badge, date, and comment count.
 */

import React from 'react';
import Link from 'next/link';
import { MessageSquare, Clock, User } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { vi } from 'date-fns/locale';
import type { PostListItem } from '@/types';

interface PostCardProps {
  post: PostListItem;
}

export default function PostCard({ post }: PostCardProps) {
  const timeAgo = formatDistanceToNow(new Date(post.created_at), {
    addSuffix: true,
    locale: vi,
  });

  return (
    <article
      className="glass-card p-6 group animate-fade-in"
      style={{ animationFillMode: 'both' }}
    >
      {/* ---- Header: Author + Date + Status ---- */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          {/* Author avatar */}
          <Link
            href={`/profile/${post.author.username}`}
            className="flex-shrink-0 transition-transform hover:scale-105"
          >
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center overflow-hidden">
              {post.author.avatar_url ? (
                <img
                  src={post.author.avatar_url}
                  alt={post.author.username}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-white text-sm font-bold">
                  {post.author.username.charAt(0).toUpperCase()}
                </span>
              )}
            </div>
          </Link>

          <div>
            <Link
              href={`/profile/${post.author.username}`}
              className="text-sm font-semibold hover:text-indigo-400 transition-colors"
              style={{ color: 'var(--text-primary)' }}
            >
              {post.author.username}
            </Link>
            <div className="flex items-center gap-1.5 mt-0.5">
              <Clock className="w-3.5 h-3.5" style={{ color: 'var(--text-muted)' }} />
              <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                {timeAgo}
              </span>
            </div>
          </div>
        </div>

        {/* Status badge */}
        <span className={post.status === 'draft' ? 'status-draft' : 'status-published'}>
          {post.status === 'draft' ? 'Bản nháp' : 'Đã xuất bản'}
        </span>
      </div>

      {/* ---- Post Title ---- */}
      <h2 className="mb-3">
        <Link
          href={`/posts/${post.slug}`}
          className="text-xl font-bold leading-snug transition-colors"
          style={{ color: 'var(--text-primary)' }}
          onMouseEnter={(e) => (e.currentTarget.style.color = '#818cf8')}
          onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--text-primary)')}
        >
          {post.title}
        </Link>
      </h2>

      {/* ---- Excerpt ---- */}
      <p
        className="text-sm leading-relaxed mb-4 line-clamp-3"
        style={{ color: 'var(--text-secondary)' }}
      >
        {post.excerpt}
      </p>

      {/* ---- Tags ---- */}
      {post.tags.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-4">
          {post.tags.map((tag) => (
            <Link key={tag.id} href={`/?tag=${tag.slug}`} className="tag-badge">
              #{tag.name}
            </Link>
          ))}
        </div>
      )}

      {/* ---- Footer: Comment count + Read more ---- */}
      <div
        className="flex items-center justify-between pt-4"
        style={{ borderTop: '1px solid var(--border)' }}
      >
        <div className="flex items-center gap-1.5" style={{ color: 'var(--text-muted)' }}>
          <MessageSquare className="w-4 h-4" />
          <span className="text-sm">{post.comment_count} bình luận</span>
        </div>

        <Link
          href={`/posts/${post.slug}`}
          className="text-sm font-medium text-indigo-400 hover:text-indigo-300 transition-colors flex items-center gap-1"
        >
          Đọc tiếp →
        </Link>
      </div>
    </article>
  );
}
