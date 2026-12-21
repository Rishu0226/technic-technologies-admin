"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { ApiClient } from "../../../../../lib/api";
import { AiGenerateOptions, generateAiContent } from "../../../../../lib/ai";
import { Save, ArrowLeft, Image as ImageIcon } from "lucide-react";
import { DeleteIconButton } from "../../../../../../components/admin/ui/ConfirmDialog";
import Link from "next/link";
import AIGenerator from "../../../../../../components/admin/ui/AIGenerator";
import ImageUpload from "../../../../../../components/admin/ui/ImageUpload";

function toDateInputValue(value?: string) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toISOString().slice(0, 10);
}

export default function BlogFormPage() {
  const router = useRouter();
  const params = useParams();
  const isNew = params.id === "new";

  const [loading, setLoading] = useState(!isNew);
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);
  const [error, setError] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    title: "",
    slug: "",
    excerpt: "",
    content: "",
    author: "",
    category: "",
    status: "Draft",
    publishedAt: "",
    featuredImage: "",
    video: "",
  });

  const [tags, setTags] = useState("");
  const [gallery, setGallery] = useState<string[]>([]);
  const [seo, setSeo] = useState({ title: "", description: "" });

  useEffect(() => {
    if (isNew) return;
    let active = true;
    const loadBlog = async () => {
      try {
        const response = await ApiClient.get(`/api/admin/blogs/${params.id}`);
        const blog = response.data;
        if (blog && active) {
          setFormData({
            title: blog.title || "",
            slug: blog.slug || "",
            excerpt: blog.excerpt || "",
            content: blog.content || "",
            author: blog.author || "",
            category: blog.category || "",
            status: blog.status || "Draft",
            publishedAt: toDateInputValue(blog.publishedAt),
            featuredImage: blog.featuredImage || "",
            video: blog.video || "",
          });
          setTags(blog.tags?.join(", ") || "");
          setGallery(blog.gallery || []);
          setSeo({
            title: blog.seo?.title || "",
            description: blog.seo?.description || "",
          });
        }
      } catch (err) {
        console.error(err);
        if (active) setError("Failed to load blog data");
      } finally {
        if (active) setLoading(false);
      }
    };
    void loadBlog();
    return () => {
      active = false;
    };
  }, [isNew, params.id]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => {
      if (name === "status" && value === "Published" && !prev.publishedAt) {
        return { ...prev, status: value, publishedAt: new Date().toISOString().slice(0, 10) };
      }
      return { ...prev, [name]: value };
    });
  };

  const removeArrayItem = (setter: React.Dispatch<React.SetStateAction<string[]>>, index: number, array: string[]) => {
    const newArray = array.filter((_, i) => i !== index);
    setter(newArray);
  };

  const applyGeneratedBlog = (data: Record<string, unknown>) => {
    const asText = (v: unknown) => (typeof v === "string" ? v.trim() : "");
    const seoObj = (data.seo && typeof data.seo === "object" ? data.seo : {}) as Record<string, unknown>;

    setFormData((prev) => ({
      ...prev,
      title: asText(data.title) || prev.title,
      slug: asText(data.slug) || prev.slug,
      excerpt: asText(data.shortDescription) || asText(data.excerpt) || prev.excerpt,
      content: asText(data.content) || asText(data.longDescription) || prev.content,
      author: asText(data.author) || prev.author || "Technic Technologies Team",
      category: asText(data.category) || prev.category,
      // Never auto-publish AI-generated content
      status: isNew ? "Draft" : prev.status,
      // Preserve manually uploaded media; never invent fake URLs
      featuredImage: prev.featuredImage || asText(data.featuredImage),
      video: prev.video || asText(data.video),
    }));

    if (Array.isArray(data.tags)) {
      const cleanedTags = data.tags.map((t) => String(t).trim()).filter(Boolean);
      if (cleanedTags.length > 0) {
        setTags(cleanedTags.join(", "));
      }
    }
    if (Array.isArray(data.gallery) && data.gallery.length > 0) {
      setGallery((prev) => (prev.length > 0 ? prev : (data.gallery as string[]).filter(Boolean)));
    }
    if (data.seo) {
      setSeo((prev) => ({
        title: asText(seoObj.title) || prev.title,
        description: asText(seoObj.description) || prev.description,
      }));
    }
  };

  const handleGenerateBlog = async (prompt: string, options?: AiGenerateOptions) => {
    const data = await generateAiContent("blog", prompt, options);
    applyGeneratedBlog(data);
  };

  const handleSeoChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setSeo({ ...seo, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingRef.current || saving) return;
    savingRef.current = true;
    setSaving(true);
    setError(null);

    const payload = {
      ...formData,
      tags: tags.split(",").map(t => t.trim()).filter(Boolean),
      gallery: gallery.filter(Boolean),
      seo,
    };

    try {
      if (isNew) {
        await ApiClient.post('/api/admin/blogs', payload);
      } else {
        await ApiClient.put(`/api/admin/blogs/${params.id}`, payload);
      }
      router.push('/admin/blogs');
    } catch (err: unknown) {
      const response = err as { response?: { data?: { error?: string; message?: string } } };
      setError(response.response?.data?.error || response.response?.data?.message || "An error occurred while saving.");
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };

  if (loading) return <div className="text-technic-text p-8">Loading...</div>;

  return (
    <div className="max-w-4xl mx-auto pb-20 ">
      <div className="flex items-center mb-8">
        <Link href="/admin/blogs" className="text-technic-muted hover:text-technic-cyan-deep mr-4 transition-colors">
          <ArrowLeft className="w-6 h-6" />
        </Link>
        <h1 className="text-3xl font-bold text-technic-text font-heading">
          {isNew ? 'Create New Blog Post' : 'Edit Blog Post'}
        </h1>
      </div>

      <AIGenerator
        onGenerate={handleGenerateBlog}
        onJobRecovered={applyGeneratedBlog}
        disabled={saving}
        replaceExisting={!isNew && Boolean(formData.title)}
        type="blog"
      />

      {error && (
        <div className="bg-technic-error-soft border border-technic-error/20 text-technic-error p-4 rounded-xl mb-6">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-8">
        {/* Basic Info */}
        <div className="bg-white border border-technic-border rounded-2xl shadow-tn-md p-6">
          <h2 className="text-xl font-bold text-technic-text mb-6">Basic Information</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="md:col-span-2">
              <label className="tn-label">Title *</label>
              <input name="title" value={formData.title} onChange={handleChange} required className="tn-input" />
            </div>
            <div>
              <label className="tn-label">Slug (URL friendly) *</label>
              <input name="slug" value={formData.slug} onChange={handleChange} required className="tn-input" />
            </div>
            <div>
              <label className="tn-label">Category *</label>
              <input name="category" value={formData.category} onChange={handleChange} required className="tn-input" />
            </div>
            <div>
              <label className="tn-label">Author *</label>
              <input name="author" value={formData.author} onChange={handleChange} required className="tn-input" />
            </div>
            <div>
              <label className="tn-label">Status</label>
              <select name="status" value={formData.status} onChange={handleChange} className="tn-input">
                <option value="Draft">Draft</option>
                <option value="Published">Published</option>
              </select>
            </div>
            <div>
              <label className="tn-label">Publish Date</label>
              <input
                type="date"
                name="publishedAt"
                value={formData.publishedAt}
                onChange={handleChange}
                className="tn-input"
              />
            </div>
            <div className="md:col-span-2">
              <label className="tn-label">Excerpt *</label>
              <textarea name="excerpt" value={formData.excerpt} onChange={handleChange} required rows={3} className="tn-input"></textarea>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="bg-white border border-technic-border rounded-2xl shadow-tn-md p-6">
          <h2 className="text-xl font-bold text-technic-text mb-6">Article Content</h2>
          <div className="mb-6">
            <label className="tn-label">Markdown Content *</label>
            <textarea name="content" value={formData.content} onChange={handleChange} required rows={15} className="tn-input font-mono text-sm leading-relaxed" placeholder="# Header\n\nParagraph text..."></textarea>
          </div>
        </div>

        {/* Media */}
        <div className="bg-white border border-technic-border rounded-2xl shadow-tn-md p-6">
          <h2 className="text-xl font-bold text-technic-text mb-6 flex items-center">
            <ImageIcon className="w-5 h-5 mr-2 text-technic-cyan-deep" /> Media
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="md:col-span-2">
              <ImageUpload
                label="Featured image"
                value={formData.featuredImage}
                folder="blogs"
                onChange={(url) => setFormData((prev) => ({ ...prev, featuredImage: url }))}
              />
            </div>
            <div className="md:col-span-2">
              <div className="flex justify-between items-center mb-3">
                <label className="block text-sm text-technic-secondary">Gallery images</label>
              </div>
              <ImageUpload
                label="Add gallery image"
                folder="blogs"
                onChange={(url) => setGallery((prev) => [...prev, url])}
              />
              <div className="mt-4 space-y-3">
                {gallery.map((item, idx) => (
                  <div key={`${item}-${idx}`} className="flex items-center gap-3">
                    <img src={item} alt="" className="h-16 w-24 rounded-lg border border-technic-border object-cover" />
                    <p className="flex-1 break-all text-xs text-technic-muted">{item}</p>
                    <DeleteIconButton onConfirm={() => removeArrayItem(setGallery, idx, gallery)} message="Delete this gallery image?" />
                  </div>
                ))}
                {gallery.length === 0 && <p className="text-technic-muted italic text-sm">No gallery images added.</p>}
              </div>
            </div>
            <div className="md:col-span-2">
              <ImageUpload
                label="Video"
                value={formData.video}
                folder="blogs"
                accept="video/mp4,video/webm,video/quicktime"
                onChange={(url) => setFormData((prev) => ({ ...prev, video: url }))}
              />
            </div>
          </div>
        </div>

        {/* Meta Data */}
        <div className="bg-white border border-technic-border rounded-2xl shadow-tn-md p-6">
          <h2 className="text-xl font-bold text-technic-text mb-6">SEO & Metadata</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="md:col-span-2">
              <label className="tn-label">Tags (comma separated)</label>
              <input value={tags} onChange={(e) => setTags(e.target.value)} className="tn-input" placeholder="technology, ai, cloud" />
            </div>
            <div>
              <label className="tn-label">SEO Title</label>
              <input name="title" value={seo.title} onChange={handleSeoChange} className="tn-input" />
            </div>
            <div className="md:col-span-2">
              <label className="tn-label">SEO Description</label>
              <textarea name="description" value={seo.description} onChange={handleSeoChange} rows={3} className="tn-input"></textarea>
            </div>
          </div>
        </div>

        <div className="flex justify-end">
          <button type="submit" disabled={saving} className="bg-brand-gradient text-white px-8 py-3 rounded-xl font-bold flex items-center hover:shadow-tn-sm transition-all disabled:opacity-50">
            {saving ? 'Saving...' : <><Save className="w-5 h-5 mr-2" /> Save Blog Post</>}
          </button>
        </div>
      </form>
    </div>
  );
}
