'use client';

/**
 * Edit Post Page — /posts/[slug]/edit
 * =====================================
 * Loads existing post data and allows the owner to edit it.
 * Guards: must be authenticated AND be the post owner.
 */

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { postsApi } from '@/lib/api';
import PostEditor from '@/components/posts/PostEditor';
import { PenSquare, Loader2, AlertCircle, ChevronLeft, Lock } from 'lucide-react';
import Link from 'next/link';
import type { PostDetail, PostFormData } from '@/types';

interface EditPostPageProps {
  params: { slug: string };
}

export default function EditPostPage({ params }: EditPostPageProps) {
  const { slug } = params;
  const router = useRouter();
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();

  const [post, setPost] = useState<PostDetail | null>(null);
  const [isLoadingPost, setIsLoadingPost] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  // Redirect if not authenticated
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.replace('/login');
    }
  }, [isAuthenticated, authLoading, router]);

  // Fetch the post
  useEffect(() => {
    if (!isAuthenticated) return;
    const fetchPost = async () => {
      setIsLoadingPost(true);
      try {
        const response = await postsApi.get(slug);
        setPost(response.data);
      } catch {
        setLoadError('Không thể tải bài viết. Bài viết có thể không tồn tại.');
      } finally {
        setIsLoadingPost(false);
      }
    };
    fetchPost();
  }, [slug, isAuthenticated]);

  const isOwner = user && post && user.id === post.author.id;

  const handleSubmit = async (data: PostFormData) => {
    setIsSubmitting(true);
    setSubmitError('');
    try {
      const response = await postsApi.update(slug, data);
      router.push(`/posts/${response.data.slug}`);
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: Record<string, string | string[]> } };
      const errData = axiosErr?.response?.data;
      if (errData) {
        const firstError = Object.values(errData)[0];
        setSubmitError(Array.isArray(firstError) ? firstError[0] : String(firstError));
      } else {
        setSubmitError('Không thể cập nhật bài viết. Vui lòng thử lại.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  // ---- Loading auth ----
  if (authLoading || (isAuthenticated && isLoadingPost)) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin text-indigo-400 mx-auto mb-3" />
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>Đang tải...</p>
        </div>
      </div>
    );
  }

  // ---- Error loading post ----
  if (loadError) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <AlertCircle className="w-12 h-12 text-red-400 mx-auto mb-4" />
        <h1 className="text-xl font-bold mb-3" style={{ color: 'var(--text-primary)' }}>{loadError}</h1>
        <Link href="/" className="btn-ghost">← Về trang chủ</Link>
      </div>
    );
  }

  // ---- Not the owner ----
  if (post && !isOwner) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <div
          className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4"
          style={{ background: 'rgba(248, 113, 113, 0.1)' }}
        >
          <Lock className="w-8 h-8 text-red-400" />
        </div>
        <h1 className="text-xl font-bold mb-3" style={{ color: 'var(--text-primary)' }}>
          Bạn không có quyền chỉnh sửa bài viết này
        </h1>
        <p className="mb-6" style={{ color: 'var(--text-secondary)' }}>
          Chỉ tác giả mới có thể chỉnh sửa bài viết của mình.
        </p>
        <Link href={`/posts/${slug}`} className="btn-ghost">← Xem bài viết</Link>
      </div>
    );
  }

  if (!post) return null;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">

      {/* ---- Page Header ---- */}
      <div className="mb-8">
        <button
          onClick={() => router.back()}
          className="flex items-center gap-1.5 text-sm mb-3 transition-colors"
          style={{ color: 'var(--text-muted)' }}
          onMouseEnter={(e) => (e.currentTarget.style.color = '#818cf8')}
          onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--text-muted)')}
        >
          <ChevronLeft className="w-4 h-4" />
          Quay lại bài viết
        </button>
        <div className="flex items-center gap-3">
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center"
            style={{
              background: 'linear-gradient(135deg, #f59e0b, #ef4444)',
              boxShadow: '0 4px 15px rgba(245, 158, 11, 0.3)',
            }}
          >
            <PenSquare className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>
              Chỉnh sửa bài viết
            </h1>
            <p className="text-sm truncate max-w-md" style={{ color: 'var(--text-muted)' }}>
              {post.title}
            </p>
          </div>
        </div>
      </div>

      {/* ---- Error Banner ---- */}
      {submitError && (
        <div
          className="flex items-center gap-2.5 px-4 py-3 rounded-xl mb-6 text-sm"
          style={{
            background: 'rgba(248, 113, 113, 0.1)',
            border: '1px solid rgba(248, 113, 113, 0.3)',
            color: '#fca5a5',
          }}
        >
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          {submitError}
        </div>
      )}

      {/* ---- Editor ---- */}
      <div
        className="rounded-2xl p-6 sm:p-8"
        style={{
          background: 'rgba(30, 41, 59, 0.6)',
          border: '1px solid var(--border)',
        }}
      >
        <PostEditor
          mode="edit"
          initialData={{
            title: post.title,
            content: post.content,
            status: post.status,
            tag_names: post.tags.map((t) => t.name),
          }}
          onSubmit={handleSubmit}
          isSubmitting={isSubmitting}
        />
      </div>
    </div>
  );
}
