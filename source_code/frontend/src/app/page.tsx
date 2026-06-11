'use client';

/**
 * Home Page — Post Feed
 * ======================
 * Displays a paginated list of published posts with search and tag filtering.
 * Features a hero section, sidebar with trending tags, and responsive grid.
 */

import React, { useState, useEffect, useCallback, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Search, TrendingUp, Loader2, Zap, Users, BookOpen } from 'lucide-react';
import { postsApi, tagsApi } from '@/lib/api';
import PostCard from '@/components/posts/PostCard';
import Pagination from '@/components/ui/Pagination';
import type { PostListItem, Tag, PaginatedResponse } from '@/types';

function HomeContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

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

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

      {/* ---- Hero Section ---- */}
      {!searchQuery && !activeTag && (
        <section className="mb-12 text-center">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full mb-6"
            style={{ background: 'rgba(99, 102, 241, 0.15)', border: '1px solid rgba(99, 102, 241, 0.3)' }}>
            <Zap className="w-4 h-4 text-indigo-400" />
            <span className="text-sm text-indigo-300 font-medium">Diễn đàn kiến thức CNTT</span>
          </div>
          <h1 className="text-5xl font-extrabold mb-4 leading-tight">
            <span className="gradient-text">Chia sẻ</span>
            <span style={{ color: 'var(--text-primary)' }}> kiến thức,</span>
            <br />
            <span style={{ color: 'var(--text-primary)' }}>cùng nhau </span>
            <span className="gradient-text">phát triển</span>
          </h1>
          <p className="text-lg max-w-2xl mx-auto mb-8" style={{ color: 'var(--text-secondary)' }}>
            Nơi các lập trình viên chia sẻ kinh nghiệm, giải pháp kỹ thuật và bài học từ thực tế.
          </p>

          {/* Stats */}
          <div className="flex items-center justify-center gap-8 mb-8">
            {[
              { icon: BookOpen, label: 'Bài viết', value: totalCount },
              { icon: Users, label: 'Chủ đề', value: tags.length },
              { icon: TrendingUp, label: 'Đang hot', value: '🔥' },
            ].map(({ icon: Icon, label, value }) => (
              <div key={label} className="text-center">
                <div className="flex items-center justify-center gap-1.5 mb-1">
                  <Icon className="w-4 h-4 text-indigo-400" />
                  <span className="text-2xl font-bold gradient-text">{value}</span>
                </div>
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{label}</p>
              </div>
            ))}
          </div>

          {/* Hero search */}
          <form onSubmit={handleSearch} className="max-w-lg mx-auto">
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
        <div className="mb-6 flex items-center gap-3">
          <h1 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>
            {searchQuery ? `Kết quả tìm kiếm: "${searchQuery}"` : `Tag: #${activeTag}`}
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

      <div className="flex gap-8">

        {/* ---- Main Feed ---- */}
        <main className="flex-1 min-w-0">
          {isLoading ? (
            <div className="flex items-center justify-center py-20">
              <div className="text-center">
                <Loader2 className="w-10 h-10 animate-spin text-indigo-400 mx-auto mb-3" />
                <p className="text-sm" style={{ color: 'var(--text-muted)' }}>Đang tải bài viết...</p>
              </div>
            </div>
          ) : posts.length === 0 ? (
            <div className="text-center py-20">
              <div
                className="w-20 h-20 rounded-2xl flex items-center justify-center mx-auto mb-4"
                style={{ background: 'rgba(99, 102, 241, 0.1)' }}
              >
                <BookOpen className="w-10 h-10 text-indigo-400 opacity-50" />
              </div>
              <h2 className="text-xl font-bold mb-2" style={{ color: 'var(--text-primary)' }}>
                Không tìm thấy bài viết
              </h2>
              <p style={{ color: 'var(--text-secondary)' }}>
                {searchQuery
                  ? 'Thử từ khóa khác hoặc xóa bộ lọc.'
                  : 'Chưa có bài viết nào. Hãy là người đầu tiên!'}
              </p>
            </div>
          ) : (
            <>
              <div className="space-y-6">
                {posts.map((post) => (
                  <PostCard key={post.id} post={post} />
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

        {/* ---- Sidebar ---- */}
        <aside className="hidden lg:block w-72 flex-shrink-0">
          {/* Tags cloud */}
          <div
            className="rounded-2xl p-5 sticky top-20"
            style={{ background: 'rgba(30, 41, 59, 0.6)', border: '1px solid var(--border)' }}
          >
            <div className="flex items-center gap-2.5 mb-4">
              <TrendingUp className="w-4 h-4 text-indigo-400" />
              <h2 className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                Chủ đề phổ biến
              </h2>
            </div>
            <div className="flex flex-wrap gap-2">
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
                <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
                  Chưa có chủ đề nào.
                </p>
              )}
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
