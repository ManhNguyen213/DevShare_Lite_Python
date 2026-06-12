'use client';

/**
 * PostCard Component
 * ===================
 * Displays a post summary in the feed/list view.
 * Features: title, excerpt, author, tags, vote buttons, bookmark toggle.
 */

import React, { useState } from 'react';
import Link from 'next/link';
import { MessageSquare, Clock, ChevronUp, ChevronDown, Bookmark } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { vi } from 'date-fns/locale';
import { votesApi, bookmarksApi } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import type { PostListItem } from '@/types';

interface PostCardProps {
  post: PostListItem;
  /** Callback to update parent state after vote/bookmark (optimistic update) */
  onUpdate?: (slug: string, updates: Partial<PostListItem>) => void;
}

export default function PostCard({ post, onUpdate }: PostCardProps) {
  const { isAuthenticated } = useAuth();
  const [voteScore, setVoteScore] = useState(post.vote_score ?? 0);
  const [userVote, setUserVote] = useState<1 | -1 | null>(post.user_vote ?? null);
  const [isBookmarked, setIsBookmarked] = useState(post.is_bookmarked ?? false);
  const [isVoting, setIsVoting] = useState(false);
  const [isBookmarking, setIsBookmarking] = useState(false);

  const timeAgo = formatDistanceToNow(new Date(post.created_at), {
    addSuffix: true,
    locale: vi,
  });

  /** Handle upvote or downvote click */
  const handleVote = async (value: 1 | -1) => {
    if (!isAuthenticated || isVoting) return;
    setIsVoting(true);

    try {
      if (userVote === value) {
        // Same vote — remove it
        const res = await votesApi.removeVote(post.slug);
        setVoteScore(res.data.vote_score);
        setUserVote(null);
        onUpdate?.(post.slug, { vote_score: res.data.vote_score, user_vote: null });
      } else {
        // New vote or change vote
        const res = await votesApi.vote(post.slug, value);
        setVoteScore(res.data.vote_score);
        setUserVote(res.data.user_vote);
        onUpdate?.(post.slug, { vote_score: res.data.vote_score, user_vote: res.data.user_vote });
      }
    } catch {
      // Silently fail — UI stays at previous state
    } finally {
      setIsVoting(false);
    }
  };

  /** Handle bookmark toggle */
  const handleBookmark = async () => {
    if (!isAuthenticated || isBookmarking) return;
    setIsBookmarking(true);

    try {
      if (isBookmarked) {
        await bookmarksApi.remove(post.slug);
        setIsBookmarked(false);
        onUpdate?.(post.slug, { is_bookmarked: false });
      } else {
        await bookmarksApi.add(post.slug);
        setIsBookmarked(true);
        onUpdate?.(post.slug, { is_bookmarked: true });
      }
    } catch {
      // Silently fail
    } finally {
      setIsBookmarking(false);
    }
  };

  return (
    <article
      className="glass-card p-5 group animate-fade-in"
      style={{ animationFillMode: 'both' }}
    >
      <div className="flex gap-4">

        {/* ====== Vote Column ====== */}
        <div className="flex flex-col items-center gap-1 pt-0.5 flex-shrink-0">
          {/* Upvote button */}
          <button
            onClick={() => handleVote(1)}
            disabled={!isAuthenticated || isVoting}
            title={isAuthenticated ? 'Upvote' : 'Đăng nhập để vote'}
            className="w-8 h-8 flex items-center justify-center rounded-lg transition-all duration-150"
            style={{
              color: userVote === 1 ? 'var(--vote-up)' : 'var(--text-muted)',
              background: userVote === 1 ? 'rgba(52, 211, 153, 0.12)' : 'transparent',
              border: `1px solid ${userVote === 1 ? 'rgba(52, 211, 153, 0.4)' : 'var(--border)'}`,
            }}
          >
            <ChevronUp className="w-4 h-4" />
          </button>

          {/* Score */}
          <span
            className="text-sm font-bold tabular-nums min-w-[1.5rem] text-center"
            style={{
              color: voteScore > 0 ? 'var(--vote-up)' : voteScore < 0 ? 'var(--vote-down)' : 'var(--text-muted)',
            }}
          >
            {voteScore}
          </span>

          {/* Downvote button */}
          <button
            onClick={() => handleVote(-1)}
            disabled={!isAuthenticated || isVoting}
            title={isAuthenticated ? 'Downvote' : 'Đăng nhập để vote'}
            className="w-8 h-8 flex items-center justify-center rounded-lg transition-all duration-150"
            style={{
              color: userVote === -1 ? 'var(--vote-down)' : 'var(--text-muted)',
              background: userVote === -1 ? 'rgba(248, 113, 113, 0.12)' : 'transparent',
              border: `1px solid ${userVote === -1 ? 'rgba(248, 113, 113, 0.4)' : 'var(--border)'}`,
            }}
          >
            <ChevronDown className="w-4 h-4" />
          </button>
        </div>

        {/* ====== Card Body ====== */}
        <div className="flex-1 min-w-0">

          {/* ---- Header: Author + Date + Status + Bookmark ---- */}
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2.5">
              {/* Author avatar */}
              <Link href={`/profile/${post.author.username}`} className="flex-shrink-0 transition-transform hover:scale-105">
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center overflow-hidden">
                  {post.author.avatar_url ? (
                    <img src={post.author.avatar_url} alt={post.author.username} className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-white text-xs font-bold">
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
                <div className="flex items-center gap-1 mt-0.5">
                  <Clock className="w-3 h-3" style={{ color: 'var(--text-muted)' }} />
                  <span className="text-xs" style={{ color: 'var(--text-muted)' }}>{timeAgo}</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {/* Status badge */}
              <span className={post.status === 'draft' ? 'status-draft' : 'status-published'}>
                {post.status === 'draft' ? 'Bản nháp' : 'Đã xuất bản'}
              </span>

              {/* Bookmark button */}
              {isAuthenticated && (
                <button
                  onClick={handleBookmark}
                  disabled={isBookmarking}
                  title={isBookmarked ? 'Bỏ lưu' : 'Lưu bài viết'}
                  className="w-8 h-8 flex items-center justify-center rounded-lg transition-all duration-150"
                  style={{
                    color: isBookmarked ? '#f59e0b' : 'var(--text-muted)',
                    background: isBookmarked ? 'rgba(245, 158, 11, 0.12)' : 'transparent',
                    border: `1px solid ${isBookmarked ? 'rgba(245, 158, 11, 0.4)' : 'var(--border)'}`,
                  }}
                >
                  <Bookmark className="w-4 h-4" fill={isBookmarked ? 'currentColor' : 'none'} />
                </button>
              )}
            </div>
          </div>

          {/* ---- Post Title ---- */}
          <h2 className="mb-2">
            <Link
              href={`/posts/${post.slug}`}
              className="text-lg font-bold leading-snug transition-colors"
              style={{ color: 'var(--text-primary)' }}
              onMouseEnter={(e) => (e.currentTarget.style.color = '#818cf8')}
              onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--text-primary)')}
            >
              {post.title}
            </Link>
          </h2>

          {/* ---- Excerpt ---- */}
          <p className="text-sm leading-relaxed mb-3 line-clamp-2" style={{ color: 'var(--text-secondary)' }}>
            {post.excerpt}
          </p>

          {/* ---- Tags ---- */}
          {post.tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mb-3">
              {post.tags.map((tag) => (
                <Link key={tag.id} href={`/?tag=${tag.slug}`} className="tag-badge">
                  #{tag.name}
                </Link>
              ))}
            </div>
          )}

          {/* ---- Footer: Comment count + Read more ---- */}
          <div className="flex items-center justify-between pt-3" style={{ borderTop: '1px solid var(--border)' }}>
            <div className="flex items-center gap-1.5" style={{ color: 'var(--text-muted)' }}>
              <MessageSquare className="w-3.5 h-3.5" />
              <span className="text-xs">{post.comment_count} bình luận</span>
            </div>

            <Link
              href={`/posts/${post.slug}`}
              className="text-xs font-medium text-indigo-400 hover:text-indigo-300 transition-colors"
            >
              Đọc tiếp →
            </Link>
          </div>

        </div>
      </div>
    </article>
  );
}
