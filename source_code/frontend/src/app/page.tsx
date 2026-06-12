'use client';

/**
 * Home Page — Post Feed
 * ======================
 * 3-column layout on desktop:
 *   Left sidebar (20%): Navigation menu
 *   Main content (55%): Hero section + post feed
 *   Right sidebar (25%): Popular tags + stats widget
 */

import React, { useState, useEffect, useCallback, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Search, TrendingUp, Loader2, Zap, Users, BookOpen,
  Home, Bookmark, Hash, PenSquare, BarChart3,
} from 'lucide-react';
import { postsApi, tagsApi } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import PostCard from '@/components/posts/PostCard';
import Pagination from '@/components/ui/Pagination';
import type { PostListItem, Tag, PaginatedResponse } from '@/types';

function HomeContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { isAuthenticated } = useAuth();

  const [posts, setPosts] = useState<PostListItem[]>([]);
  const [tags, setTags] = useState<Tag[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);

  // Read filter state from URL params
  const searchQuery = searchParams.get('search') || '';
  const activeTag = searchParams.get('tag') || '';

  const fetchPosts = useCallback(async (page: number) => {
    setIsLoading(true);
    try {
      const params: Record<string, string | number> = {
        page,
        status: 'published',
      };
      if (searchQuery) params.search = searchQuery;
      if (activeTag) params.tag = activeTag;

      const response = await postsApi.list(params);
      const data = response.data as PaginatedResponse<PostListItem>;
      setPosts(data.results);
      setTotalCount(data.count);
    } catch {
      setPosts([]);
    } finally {
      setIsLoading(false);
    }
  }, [searchQuery, activeTag]);

  useEffect(() => {
    setCurrentPage(1);
    fetchPosts(1);
  }, [searchQuery, activeTag]);

  useEffect(() => {
    fetchPosts(currentPage);
  }, [currentPage]);

  // Fetch all tags for sidebar
  useEffect(() => {
    tagsApi.list().then((res) => setTags(res.data as Tag[])).catch(() => {});
  }, []);

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleTagClick = (tagSlug: string) => {
    const params = new URLSearchParams();
    if (tagSlug) params.set('tag', tagSlug);
    router.push(`/?${params.toString()}`);
  };

  const handleSearch = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const query = formData.get('q') as string;
    const params = new URLSearchParams();
    if (query.trim()) params.set('search', query.trim());
    router.push(`/?${params.toString()}`);
  };

  /** Update a single post's vote/bookmark state without refetching */
  const handlePostUpdate = (slug: string, updates: Partial<PostListItem>) => {
    setPosts((prev) =>
      prev.map((p) => (p.slug === slug ? { ...p, ...updates } : p))
    );
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex gap-6">

        {/* ====== LEFT SIDEBAR (20%) ====== */}
        <aside className="hidden lg:block w-56 flex-shrink-0">
          <div
            className="sticky top-20 rounded-2xl p-4 space-y-1"
            style={{ background: 'var(--card-bg)', border: '1px solid var(--border)' }}
          >
            <p className="text-xs font-semibold uppercase tracking-wider mb-3 px-2" style={{ color: 'var(--text-muted)' }}>
              Điều hướng
            </p>

            {[
              { href: '/', icon: Home, label: 'Trang chủ', active: !searchQuery && !activeTag },
              { href: '/saved', icon: Bookmark, label: 'Đã lưu', auth: true },
              { href: '/my-posts', icon: BookOpen, label: 'Bài của tôi', auth: true },
              { href: '/posts/new', icon: PenSquare, label: 'Viết bài', auth: true },
            ].map(({ href, icon: Icon, label, active, auth }) => {
              if (auth && !isAuthenticated) return null;
              return (
                <Link
                  key={href}
                  href={href}
                  className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150"
                  style={{
                    color: active ? '#818cf8' : 'var(--text-secondary)',
                    background: active ? 'rgba(99, 102, 241, 0.12)' : 'transparent',
                  }}
                  onMouseEnter={(e) => {
                    if (!active) e.currentTarget.style.background = 'rgba(99, 102, 241, 0.08)';
                  }}
                  onMouseLeave={(e) => {
                    if (!active) e.currentTarget.style.background = 'transparent';
                  }}
                >
                  <Icon className="w-4 h-4 flex-shrink-0" />
                  {label}
                </Link>
              );
            })}

            <div className="divider" style={{ margin: '0.75rem 0' }} />

            <p className="text-xs font-semibold uppercase tracking-wider mb-2 px-2" style={{ color: 'var(--text-muted)' }}>
              Tags nổi bật
            </p>
            <div className="space-y-1">
              {tags.slice(0, 8).map((tag) => (
                <button
                  key={tag.id}
                  onClick={() => handleTagClick(tag.slug)}
                  className="flex items-center gap-2 w-full px-3 py-2 rounded-lg text-xs transition-all duration-150 text-left"
                  style={{
                    color: activeTag === tag.slug ? '#818cf8' : 'var(--text-secondary)',
                    background: activeTag === tag.slug ? 'rgba(99, 102, 241, 0.12)' : 'transparent',
                  }}
                  onMouseEnter={(e) => {
                    if (activeTag !== tag.slug) e.currentTarget.style.background = 'rgba(99, 102, 241, 0.08)';
                  }}
                  onMouseLeave={(e) => {
                    if (activeTag !== tag.slug) e.currentTarget.style.background = 'transparent';
                  }}
                >
                  <Hash className="w-3 h-3 flex-shrink-0" />
                  {tag.name}
                </button>
              ))}
            </div>
          </div>
        </aside>

        {/* ====== MAIN CONTENT (55%) ====== */}
        <main className="flex-1 min-w-0">

          {/* ---- Hero Section ---- */}
          {!searchQuery && !activeTag && (
            <section className="mb-10 text-center">
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full mb-5"
                style={{ background: 'rgba(99, 102, 241, 0.15)', border: '1px solid rgba(99, 102, 241, 0.3)' }}>
                <Zap className="w-4 h-4 text-indigo-400" />
                <span className="text-sm text-indigo-300 font-medium">Diễn đàn kiến thức CNTT</span>
              </div>
              <h1 className="text-4xl font-extrabold mb-3 leading-tight">
                <span className="gradient-text">Chia sẻ</span>
                <span style={{ color: 'var(--text-primary)' }}> kiến thức,</span>
                <br />
                <span style={{ color: 'var(--text-primary)' }}>cùng nhau </span>
                <span className="gradient-text">phát triển</span>
              </h1>
              <p className="text-base max-w-xl mx-auto mb-6" style={{ color: 'var(--text-secondary)' }}>
                Nơi các lập trình viên chia sẻ kinh nghiệm, giải pháp kỹ thuật và bài học từ thực tế.
              </p>

              {/* Hero search */}
              <form onSubmit={handleSearch} className="max-w-md mx-auto">
                <div className="relative">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5" style={{ color: 'var(--text-muted)' }} />
                  <input
                    name="q"
                    defaultValue={searchQuery}
                    type="search"
                    placeholder="Tìm kiếm bài viết, chủ đề..."
                    className="input-field pl-12 py-4 text-base"
                  />
                </div>
              </form>
            </section>
          )}

          {/* ---- Active Filters Banner ---- */}
          {(searchQuery || activeTag) && (
            <div className="mb-6 flex items-center gap-3 flex-wrap">
              <h1 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>
                {searchQuery ? `Kết quả: "${searchQuery}"` : `Tag: #${activeTag}`}
              </h1>
              <span className="text-sm px-3 py-1 rounded-full" style={{ background: 'rgba(99, 102, 241, 0.15)', color: '#a5b4fc' }}>
                {totalCount} bài viết
              </span>
              <button
                onClick={() => router.push('/')}
                className="text-sm text-indigo-400 hover:text-indigo-300 transition-colors"
              >
                Xóa bộ lọc ×
              </button>
            </div>
          )}

          {/* ---- Post Feed ---- */}
          {isLoading ? (
            <div className="flex items-center justify-center py-20">
              <div className="text-center">
                <Loader2 className="w-10 h-10 animate-spin text-indigo-400 mx-auto mb-3" />
                <p className="text-sm" style={{ color: 'var(--text-muted)' }}>Đang tải bài viết...</p>
              </div>
            </div>
          ) : posts.length === 0 ? (
            <div className="text-center py-20">
              <div className="w-20 h-20 rounded-2xl flex items-center justify-center mx-auto mb-4"
                style={{ background: 'rgba(99, 102, 241, 0.1)' }}>
                <BookOpen className="w-10 h-10 text-indigo-400 opacity-50" />
              </div>
              <h2 className="text-xl font-bold mb-2" style={{ color: 'var(--text-primary)' }}>
                Không tìm thấy bài viết
              </h2>
              <p style={{ color: 'var(--text-secondary)' }}>
                {searchQuery ? 'Thử từ khóa khác hoặc xóa bộ lọc.' : 'Chưa có bài viết nào. Hãy là người đầu tiên!'}
              </p>
            </div>
          ) : (
            <>
              <div className="space-y-5">
                {posts.map((post) => (
                  <PostCard key={post.id} post={post} onUpdate={handlePostUpdate} />
                ))}
              </div>
              <Pagination
                currentPage={currentPage}
                totalCount={totalCount}
                pageSize={10}
                onPageChange={handlePageChange}
              />
            </>
          )}
        </main>

        {/* ====== RIGHT SIDEBAR (25%) ====== */}
        <aside className="hidden xl:block w-64 flex-shrink-0">
          <div className="sticky top-20 space-y-4">

            {/* Stats Widget */}
            <div
              className="rounded-2xl p-5"
              style={{ background: 'var(--card-bg)', border: '1px solid var(--border)' }}
            >
              <div className="flex items-center gap-2 mb-4">
                <BarChart3 className="w-4 h-4 text-indigo-400" />
                <h2 className="font-semibold text-sm" style={{ color: 'var(--text-primary)' }}>
                  Thống kê
                </h2>
              </div>
              <div className="space-y-3">
                {[
                  { label: 'Bài viết', value: totalCount, icon: BookOpen },
                  { label: 'Chủ đề', value: tags.length, icon: Hash },
                  { label: 'Lập trình viên', value: '🚀 Growing', icon: Users },
                ].map(({ label, value, icon: Icon }) => (
                  <div key={label} className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Icon className="w-3.5 h-3.5 text-indigo-400" />
                      <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>{label}</span>
                    </div>
                    <span className="text-sm font-bold gradient-text">{value}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Tags Cloud */}
            <div
              className="rounded-2xl p-5"
              style={{ background: 'var(--card-bg)', border: '1px solid var(--border)' }}
            >
              <div className="flex items-center gap-2.5 mb-4">
                <TrendingUp className="w-4 h-4 text-indigo-400" />
                <h2 className="font-semibold text-sm" style={{ color: 'var(--text-primary)' }}>
                  Chủ đề phổ biến
                </h2>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {tags.slice(0, 20).map((tag) => (
                  <button
                    key={tag.id}
                    onClick={() => handleTagClick(tag.slug)}
                    className={`tag-badge cursor-pointer ${activeTag === tag.slug ? 'ring-2 ring-indigo-500' : ''}`}
                  >
                    #{tag.name}
                  </button>
                ))}
                {tags.length === 0 && (
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Chưa có chủ đề nào.</p>
                )}
              </div>
            </div>

          </div>
        </aside>

      </div>
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="w-10 h-10 animate-spin text-indigo-400" />
      </div>
    }>
      <HomeContent />
    </Suspense>
  );
}
