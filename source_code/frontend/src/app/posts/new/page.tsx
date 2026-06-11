'use client';

/**
 * Create Post Page — /posts/new
 * ==============================
 * Allows authenticated users to write and publish new posts.
 * Redirects to login if not authenticated.
 */

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { postsApi } from '@/lib/api';
import PostEditor from '@/components/posts/PostEditor';
import { PenSquare, Loader2, AlertCircle, ChevronLeft } from 'lucide-react';
import type { PostFormData } from '@/types';

export default function CreatePostPage() {
  const router = useRouter();
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  // Guard: redirect to login if not authenticated
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.replace('/login');
    }
  }, [isAuthenticated, authLoading, router]);

  const handleSubmit = async (data: PostFormData) => {
    setIsSubmitting(true);
    setSubmitError('');
    try {
      const response = await postsApi.create(data);
      // Navigate to the newly created post
      router.push(`/posts/${response.data.slug}`);
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: Record<string, string | string[]> } };
      const data = axiosErr?.response?.data;
      if (data) {
        const firstError = Object.values(data)[0];
        setSubmitError(Array.isArray(firstError) ? firstError[0] : String(firstError));
      } else {
        setSubmitError('Không thể tạo bài viết. Vui lòng thử lại.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="w-8 h-8 animate-spin text-indigo-400" />
      </div>
    );
  }

  if (!isAuthenticated) return null;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">

      {/* ---- Page Header ---- */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <button
            onClick={() => router.back()}
            className="flex items-center gap-1.5 text-sm mb-3 transition-colors"
            style={{ color: 'var(--text-muted)' }}
            onMouseEnter={(e) => (e.currentTarget.style.color = '#818cf8')}
            onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--text-muted)')}
          >
            <ChevronLeft className="w-4 h-4" />
            Quay lại
          </button>
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center"
              style={{
                background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
                boxShadow: '0 4px 15px rgba(99, 102, 241, 0.3)',
              }}
            >
              <PenSquare className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>
                Viết bài mới
              </h1>
              <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
                Chia sẻ kiến thức của bạn với cộng đồng
              </p>
            </div>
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
          mode="create"
          onSubmit={handleSubmit}
          isSubmitting={isSubmitting}
        />
      </div>

      {/* ---- Markdown cheatsheet tip ---- */}
      <div
        className="mt-4 px-4 py-3 rounded-xl text-xs"
        style={{
          background: 'rgba(99, 102, 241, 0.05)',
          border: '1px solid rgba(99, 102, 241, 0.15)',
          color: 'var(--text-muted)',
        }}
      >
        💡 Nội dung hỗ trợ{' '}
        <a
          href="https://www.markdownguide.org/cheat-sheet/"
          target="_blank"
          rel="noopener noreferrer"
          className="text-indigo-400 hover:text-indigo-300 transition-colors"
        >
          cú pháp Markdown
        </a>{' '}
        — **in đậm**, *nghiêng*, `code`, tiêu đề, danh sách, bảng và khối code có syntax highlighting.
      </div>
    </div>
  );
}
