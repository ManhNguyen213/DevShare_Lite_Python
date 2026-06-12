'use client';

/**
 * Saved Posts Page
 * =================
 * Displays all posts bookmarked by the current authenticated user.
 * Redirects to /login if not authenticated.
 */

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Bookmark, Loader2, BookOpen } from 'lucide-react';
import { bookmarksApi } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import PostCard from '@/components/posts/PostCard';
import type { PostListItem } from '@/types';

export default function SavedPostsPage() {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const router = useRouter();

  const [posts, setPosts] = useState<PostListItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Redirect to login if not authenticated
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push('/login');
    }
  }, [authLoading, isAuthenticated, router]);

  useEffect(() => {
    if (!isAuthenticated) return;

    const fetchBookmarks = async () => {
      setIsLoading(true);
      try {
        const response = await bookmarksApi.list();
        // Extract the post from each bookmark entry
        const bookmarkedPosts = (response.data.results ?? []).map(
          (item) => ({ ...item.post, is_bookmarked: true })
        );
        setPosts(bookmarkedPosts);
      } catch {
        setPosts([]);
      } finally {
        setIsLoading(false);
      }
    };

    fetchBookmarks();
  }, [isAuthenticated]);

  /** Remove post from local list when unbookmarked */
  const handlePostUpdate = (slug: string, updates: Partial<PostListItem>) => {
    if (updates.is_bookmarked === false) {
      setPosts((prev) => prev.filter((p) => p.slug !== slug));
    }
  };

  if (authLoading || !isAuthenticated) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="w-8 h-8 animate-spin text-indigo-400" />
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10">

      {/* ---- Page Header ---- */}
      <div className="flex items-center gap-3 mb-8">
        <div
          className="w-10 h-10 rounded-xl flex items-center justify-center"
          style={{ background: 'rgba(245, 158, 11, 0.15)', border: '1px solid rgba(245, 158, 11, 0.3)' }}
        >
          <Bookmark className="w-5 h-5 text-amber-400" />
        </div>
        <div>
          <h1 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>
            Bài viết đã lưu
          </h1>
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
            {posts.length} bài viết trong thư viện của bạn
          </p>
        </div>
      </div>

      {/* ---- Content ---- */}
      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <div className="text-center">
            <Loader2 className="w-10 h-10 animate-spin text-indigo-400 mx-auto mb-3" />
            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>Đang tải bài viết đã lưu...</p>
          </div>
        </div>
      ) : posts.length === 0 ? (
        <div className="text-center py-20">
          <div
            className="w-20 h-20 rounded-2xl flex items-center justify-center mx-auto mb-4"
            style={{ background: 'rgba(245, 158, 11, 0.1)' }}
          >
            <BookOpen className="w-10 h-10 text-amber-400 opacity-50" />
          </div>
          <h2 className="text-xl font-bold mb-2" style={{ color: 'var(--text-primary)' }}>
            Chưa có bài viết nào được lưu
          </h2>
          <p className="mb-6" style={{ color: 'var(--text-secondary)' }}>
            Nhấn vào biểu tượng 🔖 trên mỗi bài viết để lưu lại đọc sau.
          </p>
          <a href="/" className="btn-primary">
            Khám phá bài viết
          </a>
        </div>
      ) : (
        <div className="space-y-5">
          {posts.map((post) => (
            <PostCard key={post.id} post={post} onUpdate={handlePostUpdate} />
          ))}
        </div>
      )}
    </div>
  );
}
