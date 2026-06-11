'use client';

/**
 * CommentList Component
 * ======================
 * Fetches and displays all comments for a post.
 * Handles creating, updating, and deleting comments/replies.
 */

import React, { useState, useEffect, useCallback } from 'react';
import { MessageSquare, Loader2 } from 'lucide-react';
import { commentsApi } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import CommentItem from './CommentItem';
import type { Comment } from '@/types';

interface CommentListProps {
  postSlug: string;
}

export default function CommentList({ postSlug }: CommentListProps) {
  const { user, isAuthenticated } = useAuth();
  const [comments, setComments] = useState<Comment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [newComment, setNewComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  /** Fetch comments from the API. */
  const fetchComments = useCallback(async () => {
    try {
      const response = await commentsApi.list(postSlug);
      // Django returns a paginated object: { count, next, previous, results: [...] }
      // We must extract the `results` array, not use the whole object.
      const results = response.data?.results;
      setComments(Array.isArray(results) ? results : []);
    } catch {
      // Silently fail — comments not critical
      setComments([]);
    } finally {
      setIsLoading(false);
    }
  }, [postSlug]);

  useEffect(() => {
    fetchComments();
  }, [fetchComments]);

  /** Submit a new top-level comment. */
  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim()) return;

    setIsSubmitting(true);
    setError('');

    try {
      const response = await commentsApi.create(postSlug, { content: newComment.trim() });
      setComments((prev) => [...prev, response.data as Comment]);
      setNewComment('');
    } catch (err: any) {
      setError(err.response?.data?.content?.[0] || 'Không thể đăng bình luận. Thử lại sau.');
    } finally {
      setIsSubmitting(false);
    }
  };

  /** Add a reply to an existing comment. */
  const handleReply = async (parentId: number, content: string) => {
    const response = await commentsApi.create(postSlug, { content, parent_id: parentId });
    // Refresh comments to get updated nested structure
    await fetchComments();
  };

  /** Update comment content. */
  const handleUpdate = async (commentId: number, content: string) => {
    await commentsApi.update(commentId, { content });
    setComments((prev) =>
      prev.map((c) => {
        if (c.id === commentId) return { ...c, content };
        // Check replies
        return {
          ...c,
          replies: c.replies.map((r) =>
            r.id === commentId ? { ...r, content } : r
          ),
        };
      })
    );
  };

  /** Delete a comment. */
  const handleDelete = async (commentId: number) => {
    if (!confirm('Bạn có chắc muốn xóa bình luận này?')) return;
    await commentsApi.delete(commentId);
    setComments((prev) =>
      prev
        .filter((c) => c.id !== commentId)
        .map((c) => ({
          ...c,
          replies: c.replies.filter((r) => r.id !== commentId),
        }))
    );
  };

  return (
    <section className="mt-8">
      {/* ---- Section Header ---- */}
      <div className="flex items-center gap-3 mb-6">
        <div
          className="w-9 h-9 rounded-xl flex items-center justify-center"
          style={{ background: 'rgba(99, 102, 241, 0.15)' }}
        >
          <MessageSquare className="w-5 h-5 text-indigo-400" />
        </div>
        <h2 className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>
          Bình luận <span className="text-indigo-400">({comments.length})</span>
        </h2>
      </div>

      {/* ---- New Comment Form ---- */}
      {isAuthenticated ? (
        <form onSubmit={handleAddComment} className="mb-8">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 flex-shrink-0 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center">
              <span className="text-white text-sm font-bold">
                {user?.username.charAt(0).toUpperCase()}
              </span>
            </div>
            <div className="flex-1 space-y-2">
              <textarea
                id="new-comment"
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                placeholder="Chia sẻ suy nghĩ của bạn về bài viết này..."
                className={`input-field resize-none text-sm ${error ? 'error' : ''}`}
                rows={3}
              />
              {error && <p className="text-xs text-red-400">{error}</p>}
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={isSubmitting || !newComment.trim()}
                  className="btn-primary text-sm py-2 px-5"
                >
                  {isSubmitting ? (
                    <><Loader2 className="w-4 h-4 animate-spin" /> Đang gửi...</>
                  ) : (
                    'Đăng bình luận'
                  )}
                </button>
              </div>
            </div>
          </div>
        </form>
      ) : (
        <div
          className="rounded-xl p-4 mb-8 text-center text-sm"
          style={{ background: 'rgba(30, 41, 59, 0.5)', border: '1px solid var(--border)' }}
        >
          <span style={{ color: 'var(--text-secondary)' }}>
            Hãy{' '}
            <a href="/login" className="text-indigo-400 hover:text-indigo-300 font-medium">
              đăng nhập
            </a>{' '}
            để tham gia bình luận.
          </span>
        </div>
      )}

      {/* ---- Comments List ---- */}
      {isLoading ? (
        <div className="flex items-center justify-center py-8">
          <Loader2 className="w-6 h-6 animate-spin text-indigo-400" />
        </div>
      ) : !Array.isArray(comments) || comments.length === 0 ? (
        <div className="text-center py-10" style={{ color: 'var(--text-muted)' }}>
          <MessageSquare className="w-10 h-10 mx-auto mb-3 opacity-30" />
          <p className="text-sm">Chưa có bình luận nào. Hãy là người đầu tiên!</p>
        </div>
      ) : (
        <div className="space-y-0">
          {comments.map((comment) => (
            <CommentItem
              key={comment.id}
              comment={comment}
              postSlug={postSlug}
              onReply={handleReply}
              onUpdate={handleUpdate}
              onDelete={handleDelete}
            />
          ))}
        </div>
      )}
    </section>
  );
}
