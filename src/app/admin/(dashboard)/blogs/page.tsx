"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Plus, Edit, Trash2 } from "lucide-react";
import { ApiClient } from "../../../../lib/api";
import { PaginatedResponse, PaginationMeta } from "../../../../lib/pagination";
import ConfirmDialog from "../../../../../components/admin/ui/ConfirmDialog";
import Pagination from "../../../../../components/admin/ui/Pagination";
import { toast } from "react-hot-toast";

interface BlogRow {
  _id: string;
  sNo?: number;
  title: string;
  category: string;
  author: string;
  status: string;
  publishedAt?: string;
}

function formatPublishDate(value?: string) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export default function BlogsListPage() {
  const [blogs, setBlogs] = useState<BlogRow[]>([]);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [refreshTick, setRefreshTick] = useState(0);
  const [pagination, setPagination] = useState<PaginationMeta>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0,
    hasNextPage: false,
    hasPrevPage: false,
  });
  const [loading, setLoading] = useState(true);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    const loadBlogs = async () => {
      try {
        const response = await ApiClient.get<PaginatedResponse<BlogRow> | BlogRow[]>(
          `/api/admin/blogs?page=${page}&limit=${limit}`,
        );
        if (!active) return;

        const payload = response.data;
        if (Array.isArray(payload)) {
          setBlogs(payload);
          setPagination({
            page: 1,
            limit,
            total: payload.length,
            totalPages: payload.length === 0 ? 0 : 1,
            hasNextPage: false,
            hasPrevPage: false,
          });
        } else {
          const items = Array.isArray(payload?.data) ? payload.data : [];
          const meta = payload?.pagination;
          if (items.length === 0 && page > 1 && meta && meta.totalPages > 0 && page > meta.totalPages) {
            setPage(meta.totalPages);
            return;
          }
          setBlogs(items);
          if (meta) {
            setPagination(meta);
          }
        }
      } catch (err) {
        console.error(err);
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    void loadBlogs();
    return () => {
      active = false;
    };
  }, [page, limit, refreshTick]);

  const handlePageChange = (nextPage: number) => {
    setLoading(true);
    setPage(nextPage);
  };

  const handleLimitChange = (nextLimit: number) => {
    setLoading(true);
    setLimit(nextLimit);
    setPage(1);
  };

  const deleteBlog = async () => {
    if (!deleteId) return;
    try {
      await ApiClient.delete(`/api/admin/blogs/${deleteId}`);
      toast.success('Blog post deleted successfully');
      setLoading(true);
      if (blogs.length === 1 && page > 1) {
        setPage((prev) => Math.max(1, prev - 1));
      } else {
        setRefreshTick((prev) => prev + 1);
      }
    } catch (err) {
      console.error(err);
      toast.error('Failed to delete blog post');
    } finally {
      setDeleteId(null);
    }
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold text-technic-text font-heading">Blogs</h1>
        <Link 
          href="/admin/blogs/new" 
          className="bg-brand-gradient text-white px-4 py-2 rounded-lg flex items-center shadow-tn-sm hover:opacity-95 transition-all"
        >
          <Plus className="w-5 h-5 mr-2" />
          Add Blog
        </Link>
      </div>

      <div className="bg-white border border-technic-border rounded-2xl shadow-tn-md overflow-hidden">
        <div className="overflow-x-auto">
          {loading ? (
            <div className="p-8 text-center text-technic-muted">Loading blogs...</div>
          ) : blogs.length === 0 ? (
            <div className="p-8 text-center text-technic-muted">No blog posts found. Create one!</div>
          ) : (
            <table className="w-full min-w-[720px] text-left">
              <thead className="bg-technic-header text-technic-muted border-b border-technic-border">
                <tr>
                  <th className="p-4 font-medium w-20">S.No</th>
                  <th className="p-4 font-medium">Title</th>
                  <th className="p-4 font-medium">Category</th>
                  <th className="p-4 font-medium">Author</th>
                  <th className="p-4 font-medium">Publish Date</th>
                  <th className="p-4 font-medium">Status</th>
                  <th className="p-4 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {blogs.map((blog, index) => (
                  <tr key={blog._id} className="border-b border-technic-border last:border-b-0 hover:bg-technic-bg transition-colors">
                    <td className="p-4 text-technic-muted font-medium">
                      {blog.sNo ?? (pagination.page - 1) * limit + index + 1}
                    </td>
                    <td className="p-4 text-technic-text font-medium">{blog.title}</td>
                    <td className="p-4 text-technic-muted">{blog.category}</td>
                    <td className="p-4 text-technic-muted">{blog.author}</td>
                    <td className="p-4 text-technic-muted text-sm">
                      {formatPublishDate(blog.publishedAt)}
                    </td>
                    <td className="p-4">
                      <span className={`px-2 py-1 rounded-md text-xs font-medium ${blog.status === 'Published' ? 'bg-technic-success-soft text-technic-success' : 'bg-technic-neutral-soft text-technic-muted'}`}>
                        {blog.status}
                      </span>
                    </td>
                    <td className="p-4 flex space-x-3">
                      <Link href={`/admin/blogs/${blog._id}`} className="text-technic-cyan-deep hover:text-technic-cyan">
                        <Edit className="w-5 h-5" aria-hidden="true" /><span className="sr-only">Edit</span>
                      </Link>
                      <button onClick={() => setDeleteId(blog._id)} className="text-technic-error hover:text-technic-error">
                        <Trash2 className="w-5 h-5" aria-hidden="true" /><span className="sr-only">Delete</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <Pagination
          page={pagination.page}
          totalPages={pagination.totalPages}
          total={pagination.total}
          limit={limit}
          loading={loading}
          alwaysShow
          onPageChange={handlePageChange}
          onLimitChange={handleLimitChange}
        />
      </div>

      <ConfirmDialog
        open={!!deleteId}
        title="Confirm Deletion"
        content="Are you sure you want to delete this blog post? This action cannot be undone."
        onClose={() => setDeleteId(null)}
        onConfirm={deleteBlog}
      />
    </div>
  );
}
