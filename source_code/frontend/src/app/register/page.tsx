'use client';

/**
 * Register Page
 * ==============
 * New user registration form with real-time validation.
 * On success, auto-logs in and redirects to home.
 */

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import {
  UserPlus,
  Eye,
  EyeOff,
  AlertCircle,
  CheckCircle2,
  Loader2,
  Code2,
} from 'lucide-react';

export default function RegisterPage() {
  const router = useRouter();
  const { register, isAuthenticated, isLoading: authLoading } = useAuth();

  const [form, setForm] = useState({
    username: '',
    email: '',
    password: '',
    passwordConfirm: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [globalError, setGlobalError] = useState('');

  // Redirect if already logged in
  useEffect(() => {
    if (!authLoading && isAuthenticated) {
      router.replace('/');
    }
  }, [isAuthenticated, authLoading, router]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    // Clear field-specific error on change
    setErrors((prev) => ({ ...prev, [name]: '' }));
    setGlobalError('');
  };

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (!form.username.trim()) newErrors.username = 'Tên đăng nhập không được để trống.';
    else if (form.username.length < 3) newErrors.username = 'Tên đăng nhập tối thiểu 3 ký tự.';

    if (!form.email.trim()) newErrors.email = 'Email không được để trống.';
    else if (!/\S+@\S+\.\S+/.test(form.email)) newErrors.email = 'Email không hợp lệ.';

    if (!form.password) newErrors.password = 'Mật khẩu không được để trống.';
    else if (form.password.length < 8) newErrors.password = 'Mật khẩu tối thiểu 8 ký tự.';

    if (!form.passwordConfirm) newErrors.passwordConfirm = 'Vui lòng xác nhận mật khẩu.';
    else if (form.password !== form.passwordConfirm)
      newErrors.passwordConfirm = 'Mật khẩu xác nhận không khớp.';

    return newErrors;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setGlobalError('');

    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setIsLoading(true);
    try {
      await register(form.username, form.email, form.password, form.passwordConfirm);
      router.push('/');
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: Record<string, string | string[]> } };
      const data = axiosErr?.response?.data;
      if (data) {
        const fieldErrors: Record<string, string> = {};
        let hasFieldError = false;
        for (const [key, val] of Object.entries(data)) {
          const msg = Array.isArray(val) ? val[0] : String(val);
          if (['username', 'email', 'password', 'passwordConfirm'].includes(key)) {
            fieldErrors[key] = msg;
            hasFieldError = true;
          } else {
            setGlobalError(msg);
          }
        }
        if (hasFieldError) setErrors(fieldErrors);
        if (!hasFieldError && !globalError) {
          setGlobalError('Đăng ký thất bại. Vui lòng thử lại.');
        }
      } else {
        setGlobalError('Không thể kết nối tới máy chủ. Vui lòng thử lại.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const passwordStrength = () => {
    const p = form.password;
    if (!p) return null;
    if (p.length < 6) return { level: 1, label: 'Yếu', color: '#f87171' };
    if (p.length < 8) return { level: 2, label: 'Trung bình', color: '#fb923c' };
    if (p.length >= 8 && /[A-Z]/.test(p) && /\d/.test(p))
      return { level: 4, label: 'Mạnh', color: '#34d399' };
    return { level: 3, label: 'Khá', color: '#facc15' };
  };

  const strength = passwordStrength();

  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="w-8 h-8 animate-spin text-indigo-400" />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12">
      {/* Background glow */}
      <div
        className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 rounded-full blur-3xl pointer-events-none"
        style={{ background: 'radial-gradient(circle, rgba(139,92,246,0.12) 0%, transparent 70%)' }}
      />

      <div className="w-full max-w-md relative">
        <div
          className="rounded-2xl p-8"
          style={{
            background: 'rgba(30, 41, 59, 0.7)',
            backdropFilter: 'blur(20px)',
            border: '1px solid rgba(148, 163, 184, 0.15)',
            boxShadow: '0 25px 50px rgba(0, 0, 0, 0.4)',
          }}
        >
          {/* Header */}
          <div className="text-center mb-8">
            <div
              className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-4"
              style={{
                background: 'linear-gradient(135deg, #8b5cf6, #ec4899)',
                boxShadow: '0 8px 25px rgba(139, 92, 246, 0.4)',
              }}
            >
              <UserPlus className="w-7 h-7 text-white" />
            </div>
            <h1 className="text-2xl font-bold mb-1" style={{ color: 'var(--text-primary)' }}>
              Tạo tài khoản mới
            </h1>
            <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
              Tham gia cộng đồng DevShare Lite
            </p>
          </div>

          {/* Global error */}
          {globalError && (
            <div
              className="flex items-center gap-2.5 px-4 py-3 rounded-xl mb-5 text-sm"
              style={{
                background: 'rgba(248, 113, 113, 0.1)',
                border: '1px solid rgba(248, 113, 113, 0.3)',
                color: '#fca5a5',
              }}
            >
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              {globalError}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Username */}
            <div>
              <label
                htmlFor="reg-username"
                className="block text-sm font-medium mb-1.5"
                style={{ color: 'var(--text-secondary)' }}
              >
                Tên đăng nhập
              </label>
              <input
                id="reg-username"
                name="username"
                type="text"
                value={form.username}
                onChange={handleChange}
                placeholder="vd: nguyenmanh"
                className={`input-field ${errors.username ? 'error' : ''}`}
                autoComplete="username"
                autoFocus
                disabled={isLoading}
              />
              {errors.username && (
                <p className="text-xs mt-1.5 flex items-center gap-1" style={{ color: '#f87171' }}>
                  <AlertCircle className="w-3 h-3" /> {errors.username}
                </p>
              )}
            </div>

            {/* Email */}
            <div>
              <label
                htmlFor="reg-email"
                className="block text-sm font-medium mb-1.5"
                style={{ color: 'var(--text-secondary)' }}
              >
                Email
              </label>
              <input
                id="reg-email"
                name="email"
                type="email"
                value={form.email}
                onChange={handleChange}
                placeholder="vd: manh@example.com"
                className={`input-field ${errors.email ? 'error' : ''}`}
                autoComplete="email"
                disabled={isLoading}
              />
              {errors.email && (
                <p className="text-xs mt-1.5 flex items-center gap-1" style={{ color: '#f87171' }}>
                  <AlertCircle className="w-3 h-3" /> {errors.email}
                </p>
              )}
            </div>

            {/* Password */}
            <div>
              <label
                htmlFor="reg-password"
                className="block text-sm font-medium mb-1.5"
                style={{ color: 'var(--text-secondary)' }}
              >
                Mật khẩu
              </label>
              <div className="relative">
                <input
                  id="reg-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  value={form.password}
                  onChange={handleChange}
                  placeholder="Tối thiểu 8 ký tự"
                  className={`input-field pr-12 ${errors.password ? 'error' : ''}`}
                  autoComplete="new-password"
                  disabled={isLoading}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 transition-colors"
                  style={{ color: 'var(--text-muted)' }}
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {/* Password strength indicator */}
              {strength && (
                <div className="mt-2">
                  <div className="flex gap-1 mb-1">
                    {[1, 2, 3, 4].map((i) => (
                      <div
                        key={i}
                        className="h-1 flex-1 rounded-full transition-all duration-300"
                        style={{
                          background: i <= strength.level ? strength.color : 'var(--border)',
                        }}
                      />
                    ))}
                  </div>
                  <p className="text-xs" style={{ color: strength.color }}>
                    Độ mạnh: {strength.label}
                  </p>
                </div>
              )}
              {errors.password && (
                <p className="text-xs mt-1.5 flex items-center gap-1" style={{ color: '#f87171' }}>
                  <AlertCircle className="w-3 h-3" /> {errors.password}
                </p>
              )}
            </div>

            {/* Confirm Password */}
            <div>
              <label
                htmlFor="reg-password-confirm"
                className="block text-sm font-medium mb-1.5"
                style={{ color: 'var(--text-secondary)' }}
              >
                Xác nhận mật khẩu
              </label>
              <div className="relative">
                <input
                  id="reg-password-confirm"
                  name="passwordConfirm"
                  type={showConfirm ? 'text' : 'password'}
                  value={form.passwordConfirm}
                  onChange={handleChange}
                  placeholder="Nhập lại mật khẩu"
                  className={`input-field pr-12 ${errors.passwordConfirm ? 'error' : ''}`}
                  autoComplete="new-password"
                  disabled={isLoading}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm(!showConfirm)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 transition-colors"
                  style={{ color: 'var(--text-muted)' }}
                  tabIndex={-1}
                >
                  {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {form.passwordConfirm && form.password === form.passwordConfirm && !errors.passwordConfirm && (
                <p className="text-xs mt-1.5 flex items-center gap-1" style={{ color: '#34d399' }}>
                  <CheckCircle2 className="w-3 h-3" /> Mật khẩu khớp
                </p>
              )}
              {errors.passwordConfirm && (
                <p className="text-xs mt-1.5 flex items-center gap-1" style={{ color: '#f87171' }}>
                  <AlertCircle className="w-3 h-3" /> {errors.passwordConfirm}
                </p>
              )}
            </div>

            {/* Submit */}
            <button
              id="register-submit"
              type="submit"
              className="btn-primary w-full py-3 mt-2"
              disabled={isLoading}
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Đang tạo tài khoản...
                </>
              ) : (
                <>
                  <UserPlus className="w-4 h-4" />
                  Tạo tài khoản
                </>
              )}
            </button>
          </form>

          <div className="divider my-6" />

          <p className="text-center text-sm" style={{ color: 'var(--text-muted)' }}>
            Đã có tài khoản?{' '}
            <Link
              href="/login"
              className="font-semibold transition-colors"
              style={{ color: '#818cf8' }}
            >
              Đăng nhập →
            </Link>
          </p>
        </div>

        <p className="text-center mt-6 text-sm" style={{ color: 'var(--text-muted)' }}>
          <Link href="/" className="hover:text-indigo-400 transition-colors">
            ← Quay về trang chủ
          </Link>
        </p>
      </div>
    </div>
  );
}
