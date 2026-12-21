"use client";

import React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface PaginationProps {
  page: number;
  totalPages: number;
  total: number;
  limit: number;
  onPageChange: (page: number) => void;
  onLimitChange?: (limit: number) => void;
  limitOptions?: number[];
  loading?: boolean;
  alwaysShow?: boolean;
  className?: string;
}

function getVisiblePages(currentPage: number, totalPages: number): Array<number | "ellipsis"> {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }

  const pages: Array<number | "ellipsis"> = [1];
  const start = Math.max(2, currentPage - 1);
  const end = Math.min(totalPages - 1, currentPage + 1);

  if (start > 2) {
    pages.push("ellipsis");
  }

  for (let p = start; p <= end; p += 1) {
    pages.push(p);
  }

  if (end < totalPages - 1) {
    pages.push("ellipsis");
  }

  pages.push(totalPages);
  return pages;
}

export default function Pagination({
  page,
  totalPages,
  total,
  limit,
  onPageChange,
  onLimitChange,
  limitOptions = [10, 20, 50],
  loading = false,
  alwaysShow = false,
  className = "",
}: PaginationProps) {
  if (total === 0) return null;
  if (!alwaysShow && totalPages <= 1) return null;

  const safeTotalPages = Math.max(1, totalPages);
  const currentPage = Math.min(Math.max(1, page), safeTotalPages);
  const startItem = (currentPage - 1) * limit + 1;
  const endItem = Math.min(currentPage * limit, total);
  const visiblePages = getVisiblePages(currentPage, safeTotalPages);

  return (
    <div
      className={`flex flex-col gap-3 border-t border-technic-border bg-white px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between ${className}`}
    >
      <div className="flex flex-wrap items-center gap-3 text-sm text-technic-muted">
        <span>
          Showing <span className="font-medium text-technic-text">{startItem}</span>–
          <span className="font-medium text-technic-text">{endItem}</span> of{" "}
          <span className="font-medium text-technic-text">{total}</span>
        </span>

        {onLimitChange && (
          <label className="inline-flex items-center gap-2">
            <span>Rows:</span>
            <select
              aria-label="Rows per page"
              value={limit}
              disabled={loading}
              onChange={(e) => onLimitChange(Number(e.target.value))}
              className="rounded-lg border border-technic-border bg-white px-2.5 py-1 text-sm text-technic-text focus:border-technic-cyan focus:outline-none disabled:opacity-50"
            >
              {limitOptions.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      <nav aria-label="Pagination" className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => onPageChange(currentPage - 1)}
          disabled={loading || currentPage <= 1}
          className="inline-flex h-9 items-center gap-1 rounded-lg border border-technic-border bg-white px-2.5 text-sm font-medium text-technic-secondary transition-colors hover:border-technic-cyan hover:text-technic-cyan-deep disabled:pointer-events-none disabled:opacity-45"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          <span>Prev</span>
        </button>

        {visiblePages.map((item, idx) =>
          item === "ellipsis" ? (
            <span
              key={`ellipsis-${idx}`}
              className="inline-flex h-9 min-w-[2rem] items-center justify-center px-1 text-sm text-technic-muted"
            >
              …
            </span>
          ) : (
            <button
              key={item}
              type="button"
              onClick={() => onPageChange(item)}
              disabled={loading}
              aria-current={item === currentPage ? "page" : undefined}
              className={
                item === currentPage
                  ? "inline-flex h-9 min-w-[2.25rem] items-center justify-center rounded-lg bg-brand-gradient px-3 text-sm font-semibold text-white shadow-tn-sm"
                  : "inline-flex h-9 min-w-[2.25rem] items-center justify-center rounded-lg border border-technic-border bg-white px-3 text-sm font-medium text-technic-secondary transition-colors hover:border-technic-cyan hover:text-technic-cyan-deep disabled:pointer-events-none disabled:opacity-45"
              }
            >
              {item}
            </button>
          ),
        )}

        <button
          type="button"
          onClick={() => onPageChange(currentPage + 1)}
          disabled={loading || currentPage >= safeTotalPages}
          className="inline-flex h-9 items-center gap-1 rounded-lg border border-technic-border bg-white px-2.5 text-sm font-medium text-technic-secondary transition-colors hover:border-technic-cyan hover:text-technic-cyan-deep disabled:pointer-events-none disabled:opacity-45"
        >
          <span>Next</span>
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </nav>
    </div>
  );
}
