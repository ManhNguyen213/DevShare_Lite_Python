'use client';

/**
 * My Posts Page — /my-posts
 * ===========================
 * Dashboard for the logged-in user to manage all their posts.
 * Shows both published and draft posts with quick actions.
 */

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { postsApi, usersApi } from '@/lib/api';
import Pagination from '@/components/ui/Pagination';
import {
  BookOpen,
  PenSquare,
  Trash2,
  Eye,
  EyeOff,
  Loader2,
  Clock,
  MessageSquare,
  Filter,
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { vi } from 'date-fns/locale';
import type { PostListItem, PaginatedResponse } from '@/types';

type FilterStatus = 'all' | 'published' | 'draft';

export default function MyPostsPage() {
  const router = useRouter();
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();

  const [posts, setPosts] = useState<PostListItem[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<FilterStatus>('all');
  const [deletingId, setDeletingId] = useState<number | null>(null);

  // Stats
  const [publishedCount, setPublishedCount] = useState(0);
  const [draftCount, setDraftCount] = useState(0);

  // Redirect if not authenticated
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.replace('/login');
    }
  }, [isAuthenticated, authLoading, router]);

  const fetchPosts = useCallback(async (page: number, status: FilterStatus) => {
    if (!user) return;
    setIsLoading(true);
    try {
      const params: Record<string, string | number> = { page };
      if (status !== 'all') params.status = status;

      const response = await usersApi.getPosts(user.username, params);
      const data = response.data as PaginatedResponse<PostListItem>;
      setPosts(data.results);
      setTotalCount(data.count);
    } catch {
      setPosts([]);
    } finally {
      setIsLoading(false);
    }
  }, [user]);

  // Fetch counts for stats
  const fetchStats = useCallback(async () => {
    if (!user) return;
    try {
      const [pubRes, draftRes] = await Promise.all([
        usersApi.getPosts(user.username, { status: 'published', page: 1 }),
        usersApi.getPosts(user.username, { status: 'draft', page: 1 }),
      ]);
      setPublishedCount((pubRes.data as PaginatedResponse<PostListItem>).count);
      setDraftCount((draftRes.data as PaginatedResponse<PostListItem>).count);
    } catch {}
  }, [user]);

  useEffect(() => {
    if (isAuthenticated && user) {
      fetchPosts(1, filterStatus);
      fetchStats();
    }
  }, [isAuthenticated, user, filterStatus]);

  useEffect(() => {
    fetchPosts(currentPage, filterStatus);
  }, [currentPage]);

  const handleFilterChange = (status: FilterStatus) => {
    setFilterStatus(status);
    setCurrentPage(1);
  };

  const handleDelete = async (post: PostListItem) => {
    if (!confirm(`Bạn có chắc muốn xóa bài viết "${post.title}"? Hành động này không thể hoàn tác.`)) return;
    setDeletingId(post.id);
    try {
      await postsApi.delete(post.slug);
      setPosts((prev) => prev.filter((p) => p.id !== post.id));
      setTotalCount((c) => c - 1);
      if (post.status === 'published') setPublishedCount((c) => c - 1);
      else setDraftCount((c) => c - 1);
    } catch {
      alert('Không thể xóa bài viết. Vui lòng thử lại.');
    } finally {
      setDeletingId(null);
    }
  };

  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="w-8 h-8 animate-spin text-indigo-400" />
      </div>
    );
  }

  if (!isAuthenticated || !user) return null;

  const filterOptions: { label: string; value: FilterStatus; count: number }[] = [
    { label: 'Tất cả', value: 'all', count: publishedCount + draftCount },
    { label: 'Đã xuất bản', value: 'published', count: publishedCount },
    { label: 'Bản nháp', value: 'draft', count: draftCount },
  ];

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">

      {/* ---- Page Header ---- */}
      <div className="flex items-center justify-between mb-8 flex-wrap gap-4">
        <div>
          <h1 className="text-3xl font-extrabold" style={{ color: 'var(--text-primary)' }}>
            Bài viết của tôi
          </h1>
          <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>
            Quản lý tất cả bài viết của bạn
          </p>
        </div>
        <Link href="/posts/new" className="btn-primary">
          <PenSquare className="w-4 h-4" />
          Viết bài mới
        </Link>
      </div>

      {/* ---- Stats Cards ---- */}
      <div className="grid grid-cols-3 gap-4 mb-8">
        {[
          { label: 'Tổng bài viết', value: publishedCount + draftCount, icon: BookOpen, color: '#818cf8' },
          { label: 'Đã xuất bản', value: publishedCount, icon: Eye, color: '#34d399' },
          { label: 'Bản nháp', value: draftCount, icon: EyeOff, color: '#fbbf24' },
        ].map(({ label, value, icon: Icon, color }) => (
          <div
            key={label}
            className="rounded-2xl p-5 text-center"
            style={{ background: 'rgba(30, 41, 59, 0.6)', border: '1px solid var(--border)' }}
          >
            <Icon className="w-6 h-6 mx-auto mb-2" style={{ color }} />
            <p className="text-2xl font-extrabold" style={{ color: 'var(--text-primary)' }}>{value}</p>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>{label}</p>
          </div>
        ))}
      </div>

      {/* ---- Filter Tabs ---- */}
      <div
        className="flex items-center gap-1 p-1 rounded-xl mb-6 w-fit"
        style={{ background: 'rgba(15, 23, 42, 0.6)', border: '1px solid var(--border)' }}
      >
        <Filter className="w-4 h-4 ml-2" style={{ color: 'var(--text-muted)' }} />
        {filterOptions.map(({ label, value, count }) => (
          <button
            key={value}
            onClick={() => handleFilterChange(value)}
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-150"
            style={{
              background: filterStatus === value ? 'rgba(99, 102, 241, 0.2)' : 'transparent',
              color: filterStatus === value ? '#a5b4fc' : 'var(--text-muted)',
              border: filterStatus === value ? '1px solid rgba(99, 102, 241, 0.3)' : '1px solid transparent',
            }}
          >
            {label}
            <span
              className="text-xs px-1.5 py-0.5 rounded-full"
              style={{
                background: filterStatus === value ? 'rgba(99, 102, 241, 0.3)' : 'rgba(100, 116, 139, 0.2)',
                color: filterStatus === value ? '#c7d2fe' : 'var(--text-muted)',
              }}
            >
              {count}
            </span>
          </button>
        ))}
      </div>

      {/* ---- Posts List ---- */}
      {isLoading ? (
        <div className="flex items-center justify-center py-16">
          <div className="text-center">
            <Loader2 className="w-8 h-8 animate-spin text-indigo-400 mx-auto mb-3" />
            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>Đang tải...</p>
          </div>
        </div>
      ) : posts.length === 0 ? (
        <div
          className="rounded-2xl p-16 text-center"
          style={{ background: 'rgba(30, 41, 59, 0.5)', border: '1px dashed var(--border)' }}
        >
          <BookOpen className="w-12 h-12 mx-auto mb-4 opacity-30 text-indigo-400" />
          <p className="text-lg font-semibold mb-2" style={{ color: 'var(--text-secondary)' }}>
            {filterStatus === 'draft'
              ? 'Không có bản nháp nào.'
              : filterStatus === 'published'
              ? 'Bạn chưa xuất bản bài viết nào.'
              : 'Bạn chưa có bài viết nào.'}
          </p>
          <p className="text-sm mb-6" style={{ color: 'var(--text-muted)' }}>
            Bắt đầu chia sẻ kiến thức với cộng đồng ngay hôm nay!
          </p>
          <Link href="/posts/new" className="btn-primary">
            <PenSquare className="w-4 h-4" />
            Viết bài đầu tiên
          </Link>
        </div>
      ) : (
        <>
          <div className="space-y-3">
            {posts.map((post) => {
              const timeAgo = formatDistanceToNow(new Date(post.created_at), {
                addSuffix: true,
                locale: vi,
              });
              return (
                <div
                  key={post.id}
                  className="rounded-xl p-5 transition-all duration-200 group"
                  style={{
                    background: 'rgba(30, 41, 59, 0.6)',
                    border: '1px solid var(--border)',
                  }}
                  onMouseEnter={(e) =>
                    ((e.currentTarget as HTMLDivElement).style.borderColor = 'rgba(99, 102, 241, 0.3)')
                  }
                  onMouseLeave={(e) =>
                    ((e.currentTarget as HTMLDivElement).style.borderColor = 'var(--border)')
                  }
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      {/* Status + Title */}
                      <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                        <span className={post.status === 'draft' ? 'status-draft' : 'status-published'}>
                          {post.status === 'draft' ? (
                            <><EyeOff className="w-3 h-3 mr-1" inline />Nháp</>
                          ) : (
                            <><Eye className="w-3 h-3 mr-1" inline />Xuất bản</>
                          )}
                        </span>
                        <Link
                          href={`/posts/${post.slug}`}
                          className="text-base font-bold leading-snug transition-colors truncate"
                          style={{ color: 'var(--text-primary)' }}
                          onMouseEnter={(e) => (e.currentTarget.style.color = '#818cf8')}
                          onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--text-primary)')}
                        >
                          {post.title}
                        </Link>
                      </div>

                      {/* Excerpt */}
                      <p className="text-sm line-clamp-1 mb-2" style={{ color: 'var(--text-muted)' }}>
                        {post.excerpt}
                      </p>

                      {/* Meta */}
                      <div className="flex items-center gap-4 flex-wrap">
                        <span className="flex items-center gap-1 text-xs" style={{ color: 'var(--text-muted)' }}>
                          <Clock className="w-3.5 h-3.5" /> {timeAgo}
                        </span>
                        <span className="flex items-center gap-1 text-xs" style={{ color: 'var(--text-muted)' }}>
                          <MessageSquare className="w-3.5 h-3.5" /> {post.comment_count} bình luận
                        </span>
                        {post.tags.slice(0, 3).map((tag) => (
                          <span key={tag.id} className="tag-badge text-xs py-0.5 px-2">
                            #{tag.name}
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <Link
                        href={`/posts/${post.slug}/edit`}
                        className="btn-ghost text-xs py-1.5 px-3"
                        title="Chỉnh sửa"
                      >
                        <PenSquare className="w-3.5 h-3.5" />
                        Sửa
                      </Link>
                      <button
                        onClick={() => handleDelete(post)}
                        disabled={deletingId === post.id}
                        className="btn-danger text-xs py-1.5 px-3"
                        title="Xóa"
                      >
                        {deletingId === post.id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Trash2 className="w-3.5 h-3.5" />
                        )}
                        Xóa
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <Pagination
            currentPage={currentPage}
            totalCount={totalCount}
            pageSize={10}
            onPageChange={(p) => {
              setCurrentPage(p);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        </>
      )}
    </div>
  );
}
