'use client';

/**
 * Pagination Component
 * =====================
 * Displays page navigation controls based on DRF paginated response metadata.
 */

import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface PaginationProps {
  currentPage: number;
  totalCount: number;
  pageSize?: number;
  onPageChange: (page: number) => void;
}

export default function Pagination({
  currentPage,
  totalCount,
  pageSize = 10,
  onPageChange,
}: PaginationProps) {
  const totalPages = Math.ceil(totalCount / pageSize);

  if (totalPages <= 1) return null;

  // Generate page number range to show (max 5 around current page)
  const getPageNumbers = () => {
    const delta = 2;
    const range: (number | '...')[] = [];
    const left = Math.max(2, currentPage - delta);
    const right = Math.min(totalPages - 1, currentPage + delta);

    range.push(1);

    if (left > 2) range.push('...');

    for (let i = left; i <= right; i++) {
      range.push(i);
    }

    if (right < totalPages - 1) range.push('...');

    if (totalPages > 1) range.push(totalPages);

    return range;
  };

  return (
    <nav
      className="flex items-center justify-center gap-2 mt-8"
      aria-label="Pagination"
    >
      {/* Previous */}
      <button
        onClick={() => onPageChange(currentPage - 1)}
        disabled={currentPage === 1}
        className="w-9 h-9 rounded-xl flex items-center justify-center transition-all duration-200 disabled:opacity-30 disabled:cursor-not-allowed"
        style={{
          background: 'rgba(30, 41, 59, 0.5)',
          border: '1px solid var(--border)',
          color: 'var(--text-secondary)',
        }}
        aria-label="Trang trước"
      >
        <ChevronLeft className="w-4 h-4" />
      </button>

      {/* Page numbers */}
      {getPageNumbers().map((page, idx) =>
        page === '...' ? (
          <span
            key={`ellipsis-${idx}`}
            className="w-9 text-center text-sm"
            style={{ color: 'var(--text-muted)' }}
          >
            ...
          </span>
        ) : (
          <button
            key={page}
            onClick={() => onPageChange(page as number)}
            className="w-9 h-9 rounded-xl text-sm font-medium flex items-center justify-center transition-all duration-200"
            style={
              page === currentPage
                ? {
                    background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
                    color: 'white',
                    boxShadow: '0 4px 15px rgba(99, 102, 241, 0.3)',
                  }
                : {
                    background: 'rgba(30, 41, 59, 0.5)',
                    border: '1px solid var(--border)',
                    color: 'var(--text-secondary)',
                  }
            }
            aria-current={page === currentPage ? 'page' : undefined}
          >
            {page}
          </button>
        )
      )}

      {/* Next */}
      <button
        onClick={() => onPageChange(currentPage + 1)}
        disabled={currentPage === totalPages}
        className="w-9 h-9 rounded-xl flex items-center justify-center transition-all duration-200 disabled:opacity-30 disabled:cursor-not-allowed"
        style={{
          background: 'rgba(30, 41, 59, 0.5)',
          border: '1px solid var(--border)',
          color: 'var(--text-secondary)',
        }}
        aria-label="Trang tiếp"
      >
        <ChevronRight className="w-4 h-4" />
      </button>
    </nav>
  );
}
