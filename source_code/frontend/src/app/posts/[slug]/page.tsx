'use client';

/**
 * Post Detail Page — /posts/[slug]
 * ==================================
 * Displays a full post with:
 *  - Markdown content rendering
 *  - Author info + metadata
 *  - Tags
 *  - Edit/Delete controls for the owner
 *  - Comment section
 */

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { postsApi } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import MarkdownRenderer from '@/components/posts/MarkdownRenderer';
import CommentList from '@/components/comments/CommentList';
import {
  Clock,
  MessageSquare,
  PenSquare,
  Trash2,
  ChevronLeft,
  Loader2,
  AlertCircle,
  Eye,
  EyeOff,
  Calendar,
} from 'lucide-react';
import { formatDistanceToNow, format } from 'date-fns';
import { vi } from 'date-fns/locale';
import type { PostDetail } from '@/types';

interface PostDetailPageProps {
  params: { slug: string };
}

export default function PostDetailPage({ params }: PostDetailPageProps) {
  const { slug } = params;
  const router = useRouter();
  const { user, isAuthenticated } = useAuth();

  const [post, setPost] = useState<PostDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    const fetchPost = async () => {
      setIsLoading(true);
      try {
        const response = await postsApi.get(slug);
        setPost(response.data);
      } catch (err: unknown) {
        const axiosErr = err as { response?: { status?: number; data?: { error?: string } } };
        if (axiosErr?.response?.status === 404) {
          setError('Bài viết không tồn tại hoặc đã bị xóa.');
        } else {
          setError('Không thể tải bài viết. Vui lòng thử lại.');
        }
      } finally {
        setIsLoading(false);
      }
    };
    fetchPost();
  }, [slug]);

  const isOwner = isAuthenticated && user?.id === post?.author.id;

  const handleDelete = async () => {
    if (!confirm('Bạn có chắc muốn xóa bài viết này? Hành động này không thể hoàn tác.')) return;
    setIsDeleting(true);
    try {
      await postsApi.delete(slug);
      router.push('/');
    } catch {
      alert('Không thể xóa bài viết. Vui lòng thử lại.');
      setIsDeleting(false);
    }
  };

  // ---- Loading State ----
  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <Loader2 className="w-10 h-10 animate-spin text-indigo-400 mx-auto mb-3" />
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>Đang tải bài viết...</p>
        </div>
      </div>
    );
  }

  // ---- Error State ----
  if (error || !post) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <div
          className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4"
          style={{ background: 'rgba(248, 113, 113, 0.1)' }}
        >
          <AlertCircle className="w-8 h-8 text-red-400" />
        </div>
        <h1 className="text-2xl font-bold mb-3" style={{ color: 'var(--text-primary)' }}>
          Không tìm thấy bài viết
        </h1>
        <p className="mb-6" style={{ color: 'var(--text-secondary)' }}>
          {error || 'Bài viết bạn tìm kiếm không tồn tại.'}
        </p>
        <Link href="/" className="btn-primary">
          <ChevronLeft className="w-4 h-4" />
          Về trang chủ
        </Link>
      </div>
    );
  }

  const timeAgo = formatDistanceToNow(new Date(post.created_at), { addSuffix: true, locale: vi });
  const fullDate = format(new Date(post.created_at), 'dd/MM/yyyy HH:mm', { locale: vi });

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">

      {/* ---- Back button ---- */}
      <button
        onClick={() => router.back()}
        className="flex items-center gap-1.5 text-sm mb-6 transition-colors"
        style={{ color: 'var(--text-muted)' }}
        onMouseEnter={(e) => (e.currentTarget.style.color = '#818cf8')}
        onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--text-muted)')}
      >
        <ChevronLeft className="w-4 h-4" />
        Quay lại
      </button>

      {/* ---- Article ---- */}
      <article
        className="rounded-2xl overflow-hidden"
        style={{
          background: 'rgba(30, 41, 59, 0.6)',
          border: '1px solid var(--border)',
        }}
      >
        {/* Post Header */}
        <div className="p-8 pb-6" style={{ borderBottom: '1px solid var(--border)' }}>

          {/* Status badge + Owner actions */}
          <div className="flex items-center justify-between mb-4">
            <span className={post.status === 'draft' ? 'status-draft' : 'status-published'}>
              {post.status === 'draft' ? (
                <><EyeOff className="w-3 h-3 mr-1" />Bản nháp</>
              ) : (
                <><Eye className="w-3 h-3 mr-1" />Đã xuất bản</>
              )}
            </span>

            {isOwner && (
              <div className="flex items-center gap-2">
                <Link
                  href={`/posts/${slug}/edit`}
                  className="btn-ghost text-sm py-1.5 px-3"
                >
                  <PenSquare className="w-3.5 h-3.5" />
                  Chỉnh sửa
                </Link>
                <button
                  onClick={handleDelete}
                  disabled={isDeleting}
                  className="btn-danger text-sm py-1.5 px-3"
                >
                  {isDeleting ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Trash2 className="w-3.5 h-3.5" />
                  )}
                  Xóa
                </button>
              </div>
            )}
          </div>

          {/* Title */}
          <h1
            className="text-3xl sm:text-4xl font-extrabold leading-tight mb-5"
            style={{ color: 'var(--text-primary)' }}
          >
            {post.title}
          </h1>

          {/* Author + Meta */}
          <div className="flex items-center gap-4 flex-wrap">
            <Link
              href={`/profile/${post.author.username}`}
              className="flex items-center gap-2.5 group"
            >
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center overflow-hidden flex-shrink-0 transition-transform group-hover:scale-105">
                {post.author.avatar_url ? (
                  <img
                    src={post.author.avatar_url}
                    alt={post.author.username}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-white font-bold">
                    {post.author.username.charAt(0).toUpperCase()}
                  </span>
                )}
              </div>
              <div>
                <p
                  className="text-sm font-semibold transition-colors group-hover:text-indigo-400"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {post.author.username}
                </p>
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Tác giả</p>
              </div>
            </Link>

            <div className="flex items-center gap-1.5" style={{ color: 'var(--text-muted)' }}>
              <Clock className="w-4 h-4" />
              <span className="text-sm" title={fullDate}>{timeAgo}</span>
            </div>

            <div className="flex items-center gap-1.5" style={{ color: 'var(--text-muted)' }}>
              <MessageSquare className="w-4 h-4" />
              <span className="text-sm">{post.comment_count} bình luận</span>
            </div>
          </div>

          {/* Tags */}
          {post.tags.length > 0 && (
            <div className="flex flex-wrap gap-2 mt-4">
              {post.tags.map((tag) => (
                <Link key={tag.id} href={`/?tag=${tag.slug}`} className="tag-badge">
                  #{tag.name}
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* ---- Post Content ---- */}
        <div className="p-8">
          <MarkdownRenderer content={post.content} />
        </div>

        {/* ---- Updated at ---- */}
        {post.updated_at !== post.created_at && (
          <div
            className="px-8 py-3 flex items-center gap-1.5 text-xs"
            style={{
              borderTop: '1px solid var(--border)',
              color: 'var(--text-muted)',
            }}
          >
            <Calendar className="w-3.5 h-3.5" />
            Cập nhật lần cuối:{' '}
            {format(new Date(post.updated_at), 'dd/MM/yyyy HH:mm', { locale: vi })}
          </div>
        )}
      </article>

      {/* ---- Comment Section ---- */}
      <div
        className="mt-8 rounded-2xl p-6 sm:p-8"
        style={{
          background: 'rgba(30, 41, 59, 0.6)',
          border: '1px solid var(--border)',
        }}
      >
        <CommentList postSlug={slug} />
      </div>
    </div>
  );
}
