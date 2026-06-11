'use client';

/**
 * User Profile Page — /profile/[username]
 * =========================================
 * Displays a public user profile with:
 *  - Avatar, bio, join date, post count
 *  - Paginated list of their published posts
 *  - Edit profile modal (only for the profile owner)
 */

import React, { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { usersApi } from '@/lib/api';
import PostCard from '@/components/posts/PostCard';
import Pagination from '@/components/ui/Pagination';
import {
  User,
  Calendar,
  BookOpen,
  PenSquare,
  Edit3,
  Loader2,
  AlertCircle,
  X,
  Save,
} from 'lucide-react';
import { format } from 'date-fns';
import { vi } from 'date-fns/locale';
import type { User as UserType, PostListItem, PaginatedResponse } from '@/types';

interface ProfilePageProps {
  params: { username: string };
}

export default function ProfilePage({ params }: ProfilePageProps) {
  const { username } = params;
  const { user: currentUser, isAuthenticated, setUser } = useAuth();
  const router = useRouter();

  const [profile, setProfile] = useState<UserType | null>(null);
  const [posts, setPosts] = useState<PostListItem[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [isLoadingProfile, setIsLoadingProfile] = useState(true);
  const [isLoadingPosts, setIsLoadingPosts] = useState(true);
  const [profileError, setProfileError] = useState('');

  // Edit profile modal
  const [showEditModal, setShowEditModal] = useState(false);
  const [editForm, setEditForm] = useState({ bio: '', avatar_url: '' });
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [editError, setEditError] = useState('');

  const isOwnProfile = isAuthenticated && currentUser?.username === username;

  // ---- Fetch profile ----
  useEffect(() => {
    const fetchProfile = async () => {
      setIsLoadingProfile(true);
      setProfileError('');
      try {
        const response = await usersApi.getProfile(username);
        setProfile(response.data);
        setEditForm({ bio: response.data.bio || '', avatar_url: response.data.avatar_url || '' });
      } catch {
        setProfileError('Người dùng không tồn tại.');
      } finally {
        setIsLoadingProfile(false);
      }
    };
    fetchProfile();
  }, [username]);

  // ---- Fetch posts ----
  const fetchPosts = useCallback(async (page: number) => {
    setIsLoadingPosts(true);
    try {
      const response = await usersApi.getPosts(username, { page });
      const data = response.data as PaginatedResponse<PostListItem>;
      setPosts(data.results);
      setTotalCount(data.count);
    } catch {
      setPosts([]);
    } finally {
      setIsLoadingPosts(false);
    }
  }, [username]);

  useEffect(() => {
    fetchPosts(currentPage);
  }, [currentPage, fetchPosts]);

  // ---- Edit profile ----
  const handleOpenEdit = () => {
    setEditForm({ bio: profile?.bio || '', avatar_url: profile?.avatar_url || '' });
    setEditError('');
    setShowEditModal(true);
  };

  const handleSaveProfile = async () => {
    setIsSavingProfile(true);
    setEditError('');
    try {
      const response = await usersApi.updateProfile(editForm);
      setProfile(response.data);
      // Update global user state
      setUser(response.data);
      setShowEditModal(false);
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: Record<string, string | string[]> } };
      const data = axiosErr?.response?.data;
      if (data) {
        const firstError = Object.values(data)[0];
        setEditError(Array.isArray(firstError) ? firstError[0] : String(firstError));
      } else {
        setEditError('Không thể cập nhật hồ sơ. Vui lòng thử lại.');
      }
    } finally {
      setIsSavingProfile(false);
    }
  };

  // ---- Loading ----
  if (isLoadingProfile) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin text-indigo-400 mx-auto mb-3" />
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>Đang tải hồ sơ...</p>
        </div>
      </div>
    );
  }

  // ---- Not found ----
  if (profileError || !profile) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <AlertCircle className="w-12 h-12 text-red-400 mx-auto mb-4" />
        <h1 className="text-xl font-bold mb-3" style={{ color: 'var(--text-primary)' }}>
          {profileError || 'Không tìm thấy người dùng'}
        </h1>
        <Link href="/" className="btn-ghost">← Về trang chủ</Link>
      </div>
    );
  }

  const joinDate = format(new Date(profile.date_joined), 'MMMM yyyy', { locale: vi });

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">

      {/* ---- Profile Card ---- */}
      <div
        className="rounded-2xl p-8 mb-8"
        style={{
          background: 'rgba(30, 41, 59, 0.7)',
          border: '1px solid var(--border)',
          boxShadow: '0 4px 30px rgba(0, 0, 0, 0.3)',
        }}
      >
        <div className="flex items-start gap-6 flex-wrap sm:flex-nowrap">
          {/* Avatar */}
          <div className="flex-shrink-0">
            <div
              className="w-24 h-24 rounded-2xl overflow-hidden flex items-center justify-center text-4xl font-bold"
              style={{
                background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
                boxShadow: '0 8px 25px rgba(99, 102, 241, 0.4)',
              }}
            >
              {profile.avatar_url ? (
                <img src={profile.avatar_url} alt={profile.username} className="w-full h-full object-cover" />
              ) : (
                <span className="text-white">{profile.username.charAt(0).toUpperCase()}</span>
              )}
            </div>
          </div>

          {/* Info */}
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-3 flex-wrap">
              <div>
                <h1 className="text-3xl font-extrabold gradient-text">{profile.username}</h1>
                {profile.email && isOwnProfile && (
                  <p className="text-sm mt-0.5" style={{ color: 'var(--text-muted)' }}>{profile.email}</p>
                )}
              </div>
              {isOwnProfile && (
                <button onClick={handleOpenEdit} className="btn-ghost text-sm flex-shrink-0">
                  <Edit3 className="w-4 h-4" />
                  Chỉnh sửa hồ sơ
                </button>
              )}
            </div>

            {/* Bio */}
            <p
              className="mt-3 text-sm leading-relaxed"
              style={{ color: profile.bio ? 'var(--text-secondary)' : 'var(--text-muted)' }}
            >
              {profile.bio || (isOwnProfile ? 'Chưa có giới thiệu. Nhấn "Chỉnh sửa hồ sơ" để thêm.' : 'Chưa có giới thiệu.')}
            </p>

            {/* Meta stats */}
            <div className="flex items-center gap-6 mt-4 flex-wrap">
              <div className="flex items-center gap-1.5" style={{ color: 'var(--text-muted)' }}>
                <BookOpen className="w-4 h-4 text-indigo-400" />
                <span className="text-sm">
                  <strong style={{ color: 'var(--text-primary)' }}>{profile.post_count}</strong> bài viết
                </span>
              </div>
              <div className="flex items-center gap-1.5" style={{ color: 'var(--text-muted)' }}>
                <Calendar className="w-4 h-4 text-indigo-400" />
                <span className="text-sm">Tham gia {joinDate}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ---- Posts Section ---- */}
      <div>
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>
            Bài viết của{' '}
            <span className="gradient-text">{profile.username}</span>
          </h2>
          {isOwnProfile && (
            <Link href="/posts/new" className="btn-primary text-sm py-2">
              <PenSquare className="w-4 h-4" />
              Viết bài mới
            </Link>
          )}
        </div>

        {isLoadingPosts ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="w-6 h-6 animate-spin text-indigo-400" />
          </div>
        ) : posts.length === 0 ? (
          <div
            className="rounded-2xl p-12 text-center"
            style={{ background: 'rgba(30, 41, 59, 0.5)', border: '1px solid var(--border)' }}
          >
            <BookOpen className="w-10 h-10 mx-auto mb-3 opacity-30 text-indigo-400" />
            <p className="font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
              {isOwnProfile ? 'Bạn chưa có bài viết nào.' : 'Người dùng này chưa có bài viết nào.'}
            </p>
            {isOwnProfile && (
              <Link href="/posts/new" className="btn-primary text-sm mt-4 inline-flex">
                <PenSquare className="w-4 h-4" />
                Viết bài đầu tiên
              </Link>
            )}
          </div>
        ) : (
          <>
            <div className="space-y-5">
              {posts.map((post) => (
                <PostCard key={post.id} post={post} />
              ))}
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

      {/* ---- Edit Profile Modal ---- */}
      {showEditModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ background: 'rgba(0, 0, 0, 0.6)', backdropFilter: 'blur(4px)' }}
          onClick={(e) => { if (e.target === e.currentTarget) setShowEditModal(false); }}
        >
          <div
            className="w-full max-w-md rounded-2xl p-6"
            style={{
              background: '#1e293b',
              border: '1px solid rgba(148, 163, 184, 0.15)',
              boxShadow: '0 25px 50px rgba(0, 0, 0, 0.5)',
            }}
          >
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>
                Chỉnh sửa hồ sơ
              </h2>
              <button
                onClick={() => setShowEditModal(false)}
                className="p-1.5 rounded-lg transition-colors"
                style={{ color: 'var(--text-muted)' }}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {editError && (
              <div
                className="flex items-center gap-2 px-4 py-3 rounded-xl mb-4 text-sm"
                style={{
                  background: 'rgba(248, 113, 113, 0.1)',
                  border: '1px solid rgba(248, 113, 113, 0.3)',
                  color: '#fca5a5',
                }}
              >
                <AlertCircle className="w-4 h-4" /> {editError}
              </div>
            )}

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                  Giới thiệu bản thân
                </label>
                <textarea
                  value={editForm.bio}
                  onChange={(e) => setEditForm((p) => ({ ...p, bio: e.target.value }))}
                  placeholder="Chia sẻ vài điều về bản thân bạn..."
                  className="input-field resize-none text-sm"
                  rows={4}
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                  URL ảnh đại diện
                </label>
                <input
                  type="url"
                  value={editForm.avatar_url}
                  onChange={(e) => setEditForm((p) => ({ ...p, avatar_url: e.target.value }))}
                  placeholder="https://example.com/avatar.jpg"
                  className="input-field text-sm"
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 mt-6">
              <button
                onClick={() => setShowEditModal(false)}
                className="btn-ghost"
                disabled={isSavingProfile}
              >
                Hủy
              </button>
              <button
                onClick={handleSaveProfile}
                className="btn-primary"
                disabled={isSavingProfile}
              >
                {isSavingProfile ? (
                  <><Loader2 className="w-4 h-4 animate-spin" />Đang lưu...</>
                ) : (
                  <><Save className="w-4 h-4" />Lưu thay đổi</>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
