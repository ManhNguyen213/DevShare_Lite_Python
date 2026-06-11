'use client';

/**
 * PostEditor Component
 * =====================
 * Reusable Markdown editor used by both Create and Edit post pages.
 * Features:
 *  - Live Markdown preview (split-pane or toggle)
 *  - Tag input with add/remove chips
 *  - Draft / Publish status selection
 *  - Character count for title
 */

import React, { useState, useCallback } from 'react';
import { Eye, Code2, Plus, X, Loader2, Save, Send } from 'lucide-react';
import MarkdownRenderer from './MarkdownRenderer';
import type { PostFormData } from '@/types';

interface PostEditorProps {
  /** Initial values for edit mode */
  initialData?: Partial<PostFormData>;
  /** Called on form submit */
  onSubmit: (data: PostFormData, status: 'draft' | 'published') => Promise<void>;
  /** True when submission is in progress */
  isSubmitting: boolean;
  /** Page mode */
  mode: 'create' | 'edit';
}

export default function PostEditor({ initialData, onSubmit, isSubmitting, mode }: PostEditorProps) {
  const [title, setTitle] = useState(initialData?.title ?? '');
  const [content, setContent] = useState(initialData?.content ?? '');
  const [tagInput, setTagInput] = useState('');
  const [tags, setTags] = useState<string[]>(initialData?.tag_names ?? []);
  const [showPreview, setShowPreview] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // ---- Tag management ----
  const addTag = useCallback(() => {
    const cleaned = tagInput.trim().toLowerCase().replace(/\s+/g, '-');
    if (cleaned && !tags.includes(cleaned) && tags.length < 5) {
      setTags((prev) => [...prev, cleaned]);
    }
    setTagInput('');
  }, [tagInput, tags]);

  const removeTag = (tag: string) => {
    setTags((prev) => prev.filter((t) => t !== tag));
  };

  const handleTagKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addTag();
    }
    if (e.key === 'Backspace' && !tagInput && tags.length > 0) {
      setTags((prev) => prev.slice(0, -1));
    }
  };

  // ---- Validation ----
  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};
    if (!title.trim()) newErrors.title = 'Tiêu đề không được để trống.';
    else if (title.length > 200) newErrors.title = 'Tiêu đề tối đa 200 ký tự.';
    if (!content.trim()) newErrors.content = 'Nội dung không được để trống.';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // ---- Submit handlers ----
  const handleSaveDraft = async () => {
    if (!validate()) return;
    await onSubmit({ title: title.trim(), content, status: 'draft', tag_names: tags }, 'draft');
  };

  const handlePublish = async () => {
    if (!validate()) return;
    await onSubmit({ title: title.trim(), content, status: 'published', tag_names: tags }, 'published');
  };

  return (
    <div className="flex flex-col gap-6">

      {/* ---- Title Input ---- */}
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label htmlFor="post-title" className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>
            Tiêu đề bài viết
          </label>
          <span className={`text-xs ${title.length > 180 ? 'text-orange-400' : ''}`} style={{ color: title.length > 180 ? undefined : 'var(--text-muted)' }}>
            {title.length}/200
          </span>
        </div>
        <input
          id="post-title"
          type="text"
          value={title}
          onChange={(e) => { setTitle(e.target.value); setErrors((p) => ({ ...p, title: '' })); }}
          placeholder="Nhập tiêu đề hấp dẫn cho bài viết..."
          className={`input-field text-lg font-medium py-4 ${errors.title ? 'error' : ''}`}
          disabled={isSubmitting}
          maxLength={200}
        />
        {errors.title && <p className="text-xs mt-1.5 text-red-400">{errors.title}</p>}
      </div>

      {/* ---- Tags Input ---- */}
      <div>
        <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
          Tags <span style={{ color: 'var(--text-muted)' }}>(tối đa 5)</span>
        </label>
        <div
          className="flex flex-wrap items-center gap-2 px-3 py-2 rounded-xl min-h-[48px]"
          style={{
            background: 'rgba(15, 23, 42, 0.8)',
            border: '1px solid var(--border)',
          }}
          onClick={() => document.getElementById('tag-input')?.focus()}
        >
          {tags.map((tag) => (
            <span
              key={tag}
              className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium"
              style={{
                background: 'rgba(99, 102, 241, 0.2)',
                color: '#a5b4fc',
                border: '1px solid rgba(99, 102, 241, 0.4)',
              }}
            >
              #{tag}
              <button
                type="button"
                onClick={() => removeTag(tag)}
                className="hover:text-white transition-colors"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          ))}
          {tags.length < 5 && (
            <input
              id="tag-input"
              type="text"
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              onKeyDown={handleTagKeyDown}
              onBlur={addTag}
              placeholder={tags.length === 0 ? 'Thêm tag... (Enter hoặc dấu phẩy)' : '+'}
              className="flex-1 min-w-[100px] bg-transparent outline-none text-sm"
              style={{ color: 'var(--text-primary)' }}
              disabled={isSubmitting}
            />
          )}
        </div>
        <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
          Nhấn Enter hoặc dấu phẩy để thêm tag.
        </p>
      </div>

      {/* ---- Content Editor ---- */}
      <div>
        {/* Toolbar */}
        <div className="flex items-center justify-between mb-1.5">
          <label className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>
            Nội dung <span className="text-xs font-normal" style={{ color: 'var(--text-muted)' }}>(hỗ trợ Markdown)</span>
          </label>
          <button
            type="button"
            onClick={() => setShowPreview(!showPreview)}
            className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg transition-all"
            style={{
              background: showPreview ? 'rgba(99, 102, 241, 0.2)' : 'rgba(30, 41, 59, 0.8)',
              border: '1px solid',
              borderColor: showPreview ? 'rgba(99, 102, 241, 0.4)' : 'var(--border)',
              color: showPreview ? '#a5b4fc' : 'var(--text-secondary)',
            }}
          >
            {showPreview ? <Code2 className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            {showPreview ? 'Xem code' : 'Xem trước'}
          </button>
        </div>

        {showPreview ? (
          /* Preview Panel */
          <div
            className="rounded-xl p-6 min-h-[400px]"
            style={{
              background: 'rgba(15, 23, 42, 0.6)',
              border: '1px solid var(--border)',
            }}
          >
            {content ? (
              <MarkdownRenderer content={content} />
            ) : (
              <p className="text-sm italic" style={{ color: 'var(--text-muted)' }}>
                Chưa có nội dung để xem trước...
              </p>
            )}
          </div>
        ) : (
          /* Editor Textarea */
          <>
            <textarea
              id="post-content"
              value={content}
              onChange={(e) => { setContent(e.target.value); setErrors((p) => ({ ...p, content: '' })); }}
              placeholder={`# Tiêu đề lớn\n\nViết nội dung bài viết của bạn tại đây...\n\n## Hỗ trợ Markdown\n\n- **In đậm**, *nghiêng*, \`code inline\`\n- Danh sách, bảng, blockquote\n- \`\`\`js\\nconsole.log('Hello!');\n\`\`\``}
              className={`input-field resize-none font-mono text-sm leading-relaxed ${errors.content ? 'error' : ''}`}
              style={{ minHeight: '400px', fontFamily: "'JetBrains Mono', monospace" }}
              disabled={isSubmitting}
            />
            {errors.content && <p className="text-xs mt-1.5 text-red-400">{errors.content}</p>}
          </>
        )}
      </div>

      {/* ---- Action Buttons ---- */}
      <div
        className="flex items-center justify-between pt-4"
        style={{ borderTop: '1px solid var(--border)' }}
      >
        <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
          {content.length > 0 && `${content.split(/\s+/).filter(Boolean).length} từ`}
        </p>

        <div className="flex items-center gap-3">
          {/* Save as Draft */}
          <button
            type="button"
            onClick={handleSaveDraft}
            disabled={isSubmitting}
            className="btn-ghost"
          >
            {isSubmitting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            Lưu nháp
          </button>

          {/* Publish */}
          <button
            type="button"
            onClick={handlePublish}
            disabled={isSubmitting}
            className="btn-primary"
          >
            {isSubmitting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
            {mode === 'create' ? 'Xuất bản' : 'Cập nhật & Xuất bản'}
          </button>
        </div>
      </div>
    </div>
  );
}
