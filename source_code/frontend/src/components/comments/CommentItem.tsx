'use client';

/**
 * CommentItem Component
 * ======================
 * Displays a single comment with its author, content, timestamp,
 * edit/delete actions for the owner, and an inline reply form.
 * Also renders nested replies.
 */

import React, { useState } from 'react';
import Link from 'next/link';
import { formatDistanceToNow } from 'date-fns';
import { vi } from 'date-fns/locale';
import { MessageSquare, Edit2, Trash2, X, Check } from 'lucide-react';
import { commentsApi } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import type { Comment } from '@/types';

interface CommentItemProps {
  comment: Comment;
  postSlug: string;
  onReply: (parentId: number, content: string) => Promise<void>;
  onUpdate: (commentId: number, content: string) => Promise<void>;
  onDelete: (commentId: number) => Promise<void>;
  isReply?: boolean;
}

export default function CommentItem({
  comment,
  postSlug,
  onReply,
  onUpdate,
  onDelete,
  isReply = false,
}: CommentItemProps) {
  const { user, isAuthenticated } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [isReplying, setIsReplying] = useState(false);
  const [editContent, setEditContent] = useState(comment.content);
  const [replyContent, setReplyContent] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isOwner = user?.id === comment.author.id;
  const timeAgo = formatDistanceToNow(new Date(comment.created_at), {
    addSuffix: true,
    locale: vi,
  });

  const handleUpdate = async () => {
    if (!editContent.trim()) return;
    setIsSubmitting(true);
    try {
      await onUpdate(comment.id, editContent);
      setIsEditing(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReply = async () => {
    if (!replyContent.trim()) return;
    setIsSubmitting(true);
    try {
      await onReply(comment.id, replyContent);
      setReplyContent('');
      setIsReplying(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className={`${isReply ? 'ml-10 mt-3' : 'mt-4'}`}>
      <div
        className="rounded-xl p-4 transition-colors"
        style={{
          background: isReply
            ? 'rgba(15, 23, 42, 0.5)'
            : 'rgba(30, 41, 59, 0.5)',
          border: '1px solid var(--border)',
        }}
      >
        {/* ---- Comment Header ---- */}
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2.5">
            <Link href={`/profile/${comment.author.username}`}>
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center overflow-hidden">
                {comment.author.avatar_url ? (
                  <img
                    src={comment.author.avatar_url}
                    alt={comment.author.username}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-white text-xs font-bold">
                    {comment.author.username.charAt(0).toUpperCase()}
                  </span>
                )}
              </div>
            </Link>
            <div>
              <Link
                href={`/profile/${comment.author.username}`}
                className="text-sm font-semibold hover:text-indigo-400 transition-colors"
                style={{ color: 'var(--text-primary)' }}
              >
                {comment.author.username}
              </Link>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                {timeAgo}
              </p>
            </div>
          </div>

          {/* Actions for comment owner */}
          {isOwner && !isEditing && (
            <div className="flex items-center gap-1">
              <button
                onClick={() => setIsEditing(true)}
                className="p-1.5 rounded-lg transition-colors hover:bg-indigo-500/10"
                style={{ color: 'var(--text-muted)' }}
                title="Chỉnh sửa"
              >
                <Edit2 className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => onDelete(comment.id)}
                className="p-1.5 rounded-lg transition-colors hover:bg-red-500/10 text-red-400"
                title="Xóa"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>

        {/* ---- Comment Body ---- */}
        {isEditing ? (
          <div className="space-y-2">
            <textarea
              value={editContent}
              onChange={(e) => setEditContent(e.target.value)}
              className="input-field resize-none text-sm"
              rows={3}
              autoFocus
            />
            <div className="flex gap-2">
              <button
                onClick={handleUpdate}
                disabled={isSubmitting}
                className="btn-primary text-xs py-1.5 px-3"
              >
                <Check className="w-3.5 h-3.5" />
                Lưu
              </button>
              <button
                onClick={() => { setIsEditing(false); setEditContent(comment.content); }}
                className="btn-ghost text-xs py-1.5 px-3"
              >
                <X className="w-3.5 h-3.5" />
                Hủy
              </button>
            </div>
          </div>
        ) : (
          <p className="text-sm leading-relaxed whitespace-pre-wrap" style={{ color: 'var(--text-secondary)' }}>
            {comment.content}
          </p>
        )}

        {/* ---- Reply Button (only for top-level comments) ---- */}
        {!isReply && isAuthenticated && !isEditing && (
          <button
            onClick={() => setIsReplying(!isReplying)}
            className="mt-3 text-xs font-medium flex items-center gap-1.5 transition-colors"
            style={{ color: 'var(--text-muted)' }}
            onMouseEnter={(e) => (e.currentTarget.style.color = '#818cf8')}
            onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--text-muted)')}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            Trả lời
          </button>
        )}
      </div>

      {/* ---- Inline Reply Form ---- */}
      {isReplying && (
        <div className="ml-10 mt-2 space-y-2 animate-slide-up">
          <textarea
            value={replyContent}
            onChange={(e) => setReplyContent(e.target.value)}
            placeholder="Viết câu trả lời..."
            className="input-field resize-none text-sm"
            rows={2}
            autoFocus
          />
          <div className="flex gap-2">
            <button
              onClick={handleReply}
              disabled={isSubmitting || !replyContent.trim()}
              className="btn-primary text-xs py-1.5 px-3"
            >
              Gửi
            </button>
            <button
              onClick={() => { setIsReplying(false); setReplyContent(''); }}
              className="btn-ghost text-xs py-1.5 px-3"
            >
              Hủy
            </button>
          </div>
        </div>
      )}

      {/* ---- Nested Replies ---- */}
      {comment.replies && comment.replies.length > 0 && (
        <div className="space-y-0">
          {comment.replies.map((reply) => (
            <CommentItem
              key={reply.id}
              comment={{ ...reply, replies: [] }}
              postSlug={postSlug}
              onReply={onReply}
              onUpdate={onUpdate}
              onDelete={onDelete}
              isReply={true}
            />
          ))}
        </div>
      )}
    </div>
  );
}
