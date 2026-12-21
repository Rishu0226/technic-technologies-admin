"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { ApiClient } from "../../../../../lib/api";
import { AiGenerateOptions, generateAiContent } from "../../../../../lib/ai";
import {
  Save,
  ArrowLeft,
  Image as ImageIcon,
  Video as VideoIcon,
  Search,
  Share2,
  Plus,
  HelpCircle,
  Link2,
  Wand2,
} from "lucide-react";
import { DeleteIconButton } from "../../../../../../components/admin/ui/ConfirmDialog";
import Link from "next/link";
import AIGenerator from "../../../../../../components/admin/ui/AIGenerator";
import ImageUpload from "../../../../../../components/admin/ui/ImageUpload";
import GalleryManager from "../../../../../../components/admin/blog/GalleryManager";
import SeoPreviews from "../../../../../../components/admin/blog/SeoPreviews";
import SeoAnalysisPanel from "../../../../../../components/admin/blog/SeoAnalysisPanel";
import {
  emptyImageMeta,
  emptyVideoMeta,
  parseImageFromApi,
  slugifyBlogTitle,
  toDateInputValue,
  type BlogAuthorProfileState,
  type BlogBasicState,
  type BlogFaqItem,
  type BlogImageMetaState,
  type BlogReferenceItem,
  type BlogSeoState,
  type BlogVideoMetaState,
} from "../../../../../../components/admin/blog/types";

interface CatalogChoice {
  slug: string;
  label: string;
}

const SITE_BASE = (process.env.NEXT_PUBLIC_SITE_URL || "https://www.technictechnologies.tech").replace(/\/+$/, "");

export default function BlogFormPage() {
  const router = useRouter();
  const params = useParams();
  const isNew = params.id === "new";

  const [loading, setLoading] = useState(!isNew);
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);
  const [slugTouched, setSlugTouched] = useState(!isNew);
  const [error, setError] = useState<string | null>(null);

  const [formData, setFormData] = useState<BlogBasicState>({
    title: "",
    subtitle: "",
    slug: "",
    excerpt: "",
    content: "",
    author: "",
    category: "",
    status: "Draft",
    publishedAt: "",
  });

  const [authorProfile, setAuthorProfile] = useState<BlogAuthorProfileState>({
    name: "",
    type: "Person",
    role: "",
    bio: "",
    avatar: "",
    url: "",
  });

  const [tags, setTags] = useState("");
  const [featuredImage, setFeaturedImage] = useState<BlogImageMetaState>(() => emptyImageMeta(0));
  const [gallery, setGallery] = useState<BlogImageMetaState[]>([]);
  const [video, setVideo] = useState<BlogVideoMetaState>(() => emptyVideoMeta());
  const [faqs, setFaqs] = useState<BlogFaqItem[]>([]);
  const [references, setReferences] = useState<BlogReferenceItem[]>([]);
  const [relatedServiceSlugs, setRelatedServiceSlugs] = useState<string[]>([]);
  const [relatedProductSlugs, setRelatedProductSlugs] = useState<string[]>([]);
  const [serviceChoices, setServiceChoices] = useState<CatalogChoice[]>([]);
  const [productChoices, setProductChoices] = useState<CatalogChoice[]>([]);

  const [seo, setSeo] = useState<BlogSeoState>({
    title: "",
    description: "",
    focusKeyword: "",
    secondaryKeywords: "",
    canonicalUrl: "",
    noIndex: false,
    noFollow: false,
    ogTitle: "",
    ogDescription: "",
    ogImage: "",
    ogImageAlt: "",
    twitterTitle: "",
    twitterDescription: "",
    twitterImage: "",
    twitterImageAlt: "",
  });

  useEffect(() => {
    let active = true;

    const loadChoices = async () => {
      try {
        const [srvRes, prodRes] = await Promise.all([
          ApiClient.get<Array<{ slug?: string; title?: string }>>("/api/admin/services").catch(() => ({ data: [] })),
          ApiClient.get<Array<{ slug?: string; name?: string }>>("/api/admin/products").catch(() => ({ data: [] })),
        ]);
        if (!active) return;
        setServiceChoices(
          (Array.isArray(srvRes.data) ? srvRes.data : [])
            .filter((s) => s.slug && s.title)
            .map((s) => ({ slug: String(s.slug), label: String(s.title) })),
        );
        setProductChoices(
          (Array.isArray(prodRes.data) ? prodRes.data : [])
            .filter((p) => p.slug && p.name)
            .map((p) => ({ slug: String(p.slug), label: String(p.name) })),
        );
      } catch {
        // Non-blocking
      }
    };

    void loadChoices();

    if (isNew) {
      return () => {
        active = false;
      };
    }

    const loadBlog = async () => {
      try {
        const response = await ApiClient.get<Record<string, unknown>>(`/api/admin/blogs/${params.id}`);
        const blog = response.data;
        if (blog && active) {
          setFormData({
            title: String(blog.title || ""),
            subtitle: String(blog.subtitle || ""),
            slug: String(blog.slug || ""),
            excerpt: String(blog.excerpt || ""),
            content: String(blog.content || ""),
            author: String(blog.author || ""),
            category: String(blog.category || ""),
            status: blog.status === "Published" ? "Published" : "Draft",
            publishedAt: toDateInputValue(typeof blog.publishedAt === "string" ? blog.publishedAt : undefined),
          });
          setSlugTouched(true);

          const rawAuthor = (blog.authorProfile && typeof blog.authorProfile === "object"
            ? blog.authorProfile
            : {}) as Record<string, unknown>;
          setAuthorProfile({
            name: String(rawAuthor.name || blog.author || ""),
            type: rawAuthor.type === "Organization" ? "Organization" : "Person",
            role: String(rawAuthor.role || ""),
            bio: String(rawAuthor.bio || ""),
            avatar: String(rawAuthor.avatar || ""),
            url: String(rawAuthor.url || ""),
          });

          setTags(Array.isArray(blog.tags) ? blog.tags.join(", ") : "");
          setFeaturedImage(parseImageFromApi(blog.featuredImage, blog.featuredImageMeta, 0));

          const gallerySource =
            Array.isArray(blog.galleryMeta) && blog.galleryMeta.length > 0
              ? blog.galleryMeta
              : Array.isArray(blog.gallery)
                ? blog.gallery
                : [];
          setGallery(
            gallerySource
              .map((item, idx) => parseImageFromApi(item, Array.isArray(blog.galleryMeta) ? blog.galleryMeta[idx] : undefined, idx))
              .filter((item) => Boolean(item.url)),
          );

          const rawVideo = (blog.videoMeta && typeof blog.videoMeta === "object"
            ? blog.videoMeta
            : typeof blog.video === "object" && blog.video !== null
              ? blog.video
              : {}) as Record<string, unknown>;
          setVideo({
            url: String(rawVideo.url || (typeof blog.video === "string" ? blog.video : "") || ""),
            title: String(rawVideo.title || ""),
            description: String(rawVideo.description || ""),
            thumbnail: String(rawVideo.thumbnail || ""),
            duration: String(rawVideo.duration || ""),
            uploadDate: toDateInputValue(typeof rawVideo.uploadDate === "string" ? rawVideo.uploadDate : undefined),
            transcript: String(rawVideo.transcript || ""),
            captionsUrl: String(rawVideo.captionsUrl || ""),
            mimeType: String(rawVideo.mimeType || ""),
          });

          setFaqs(
            Array.isArray(blog.faqs)
              ? blog.faqs.map((f: Record<string, unknown>) => ({
                  question: String(f?.question || ""),
                  answer: String(f?.answer || ""),
                }))
              : [],
          );
          setReferences(
            Array.isArray(blog.references)
              ? blog.references.map((r: Record<string, unknown>) => ({
                  label: String(r?.label || ""),
                  url: String(r?.url || ""),
                }))
              : [],
          );
          setRelatedServiceSlugs(Array.isArray(blog.relatedServiceSlugs) ? blog.relatedServiceSlugs.map(String) : []);
          setRelatedProductSlugs(Array.isArray(blog.relatedProductSlugs) ? blog.relatedProductSlugs.map(String) : []);

          const rawSeo = (blog.seo && typeof blog.seo === "object" ? blog.seo : {}) as Record<string, unknown>;
          setSeo({
            title: String(rawSeo.title || ""),
            description: String(rawSeo.description || ""),
            focusKeyword: String(rawSeo.focusKeyword || ""),
            secondaryKeywords: Array.isArray(rawSeo.secondaryKeywords) ? rawSeo.secondaryKeywords.join(", ") : "",
            canonicalUrl: String(rawSeo.canonicalUrl || ""),
            noIndex: Boolean(rawSeo.noIndex),
            noFollow: Boolean(rawSeo.noFollow),
            ogTitle: String(rawSeo.ogTitle || ""),
            ogDescription: String(rawSeo.ogDescription || ""),
            ogImage: String(rawSeo.ogImage || ""),
            ogImageAlt: String(rawSeo.ogImageAlt || ""),
            twitterTitle: String(rawSeo.twitterTitle || ""),
            twitterDescription: String(rawSeo.twitterDescription || ""),
            twitterImage: String(rawSeo.twitterImage || ""),
            twitterImageAlt: String(rawSeo.twitterImageAlt || ""),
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
    if (name === "slug") {
      setSlugTouched(true);
    }
    setFormData((prev) => {
      const next = { ...prev, [name]: value } as BlogBasicState;
      if (name === "title" && isNew && !slugTouched) {
        next.slug = slugifyBlogTitle(value);
      }
      if (name === "status" && value === "Published" && !prev.publishedAt) {
        next.publishedAt = new Date().toISOString().slice(0, 10);
      }
      return next;
    });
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
      status: isNew ? "Draft" : prev.status,
    }));

    const genImg = asText(data.featuredImage);
    if (!featuredImage.url && genImg) {
      setFeaturedImage((prev) => ({ ...prev, url: genImg }));
    }

    if (Array.isArray(data.tags)) {
      const cleanedTags = data.tags.map((t) => String(t).trim()).filter(Boolean);
      if (cleanedTags.length > 0) {
        setTags(cleanedTags.join(", "));
      }
    }
    if (data.seo) {
      setSeo((prev) => ({
        ...prev,
        title: prev.title || asText(seoObj.title),
        description: prev.description || asText(seoObj.description),
      }));
    }
  };

  const handleGenerateBlog = async (prompt: string, options?: AiGenerateOptions) => {
    const data = await generateAiContent("blog", prompt, options);
    applyGeneratedBlog(data);
  };

  const populateRecommendedSeo = () => {
    const fallbackDesc = formData.excerpt.trim().slice(0, 160);
    setSeo((prev) => ({
      ...prev,
      title: prev.title || formData.title.trim().slice(0, 60),
      description: prev.description || fallbackDesc,
      ogTitle: prev.ogTitle || prev.title || formData.title.trim(),
      ogDescription: prev.ogDescription || prev.description || fallbackDesc,
      ogImage: prev.ogImage || featuredImage.url,
      ogImageAlt: prev.ogImageAlt || featuredImage.alt,
      twitterTitle: prev.twitterTitle || prev.ogTitle || prev.title || formData.title.trim(),
      twitterDescription: prev.twitterDescription || prev.ogDescription || prev.description || fallbackDesc,
      twitterImage: prev.twitterImage || prev.ogImage || featuredImage.url,
      twitterImageAlt: prev.twitterImageAlt || prev.ogImageAlt || featuredImage.alt,
    }));
  };

  const toggleSlugSelection = (
    slug: string,
    setter: React.Dispatch<React.SetStateAction<string[]>>,
  ) => {
    setter((prev) => (prev.includes(slug) ? prev.filter((item) => item !== slug) : [...prev, slug]));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingRef.current || saving) return;
    savingRef.current = true;
    setSaving(true);
    setError(null);

    const cleanedGallery = gallery
      .filter((item) => item.url.trim())
      .map((item, idx) => ({ ...item, order: idx }));

    const payload = {
      ...formData,
      authorProfile: {
        ...authorProfile,
        name: authorProfile.name.trim() || formData.author.trim(),
      },
      featuredImage: featuredImage.url.trim(),
      featuredImageMeta: featuredImage.url.trim() ? featuredImage : undefined,
      gallery: cleanedGallery.map((g) => g.url.trim()),
      galleryMeta: cleanedGallery,
      video: video.url.trim(),
      videoMeta: video.url.trim() ? video : undefined,
      tags: tags.split(",").map((t) => t.trim()).filter(Boolean),
      faqs: faqs.filter((f) => f.question.trim() && f.answer.trim()),
      references: references.filter((r) => r.label.trim() && r.url.trim()),
      relatedServiceSlugs,
      relatedProductSlugs,
      seo: {
        ...seo,
        secondaryKeywords: seo.secondaryKeywords.split(",").map((k) => k.trim()).filter(Boolean),
      },
    };

    try {
      if (isNew) {
        await ApiClient.post("/api/admin/blogs", payload);
      } else {
        await ApiClient.put(`/api/admin/blogs/${params.id}`, payload);
      }
      router.push("/admin/blogs");
    } catch (err: unknown) {
      const response = err as { response?: { data?: { error?: string; message?: string } } };
      setError(response.response?.data?.error || response.response?.data?.message || "An error occurred while saving.");
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };

  if (loading) return <div className="text-technic-text p-8">Loading...</div>;

  const wordCount = formData.content.trim() ? formData.content.trim().split(/\s+/).filter(Boolean).length : 0;
  const readingMinutes = Math.max(1, Math.ceil(wordCount / 220));
  const previewUrl = seo.canonicalUrl.trim() || `${SITE_BASE}/blog/${formData.slug || "article-slug"}`;

  return (
    <div className="max-w-5xl mx-auto pb-20">
      <div className="flex items-center mb-8">
        <Link href="/admin/blogs" className="text-technic-muted hover:text-technic-cyan-deep mr-4 transition-colors">
          <ArrowLeft className="w-6 h-6" />
        </Link>
        <h1 className="text-3xl font-bold text-technic-text font-heading">
          {isNew ? "Create New Blog Post" : "Edit Blog Post"}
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
        {/* 1. Basic Information */}
        <div className="bg-white border border-technic-border rounded-2xl shadow-tn-md p-6">
          <h2 className="text-xl font-bold text-technic-text mb-6">Basic Information</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="md:col-span-2">
              <label className="tn-label">Title *</label>
              <input name="title" value={formData.title} onChange={handleChange} required className="tn-input" />
            </div>
            <div className="md:col-span-2">
              <label className="tn-label">Subtitle (Optional)</label>
              <input
                name="subtitle"
                value={formData.subtitle}
                onChange={handleChange}
                placeholder="Supporting subheading shown beneath the article H1"
                className="tn-input"
              />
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
              <label className="tn-label">Tags (comma separated)</label>
              <input
                value={tags}
                onChange={(e) => setTags(e.target.value)}
                className="tn-input"
                placeholder="cybersecurity, cloud, architecture"
              />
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
              <textarea name="excerpt" value={formData.excerpt} onChange={handleChange} required rows={3} className="tn-input" />
            </div>
          </div>

          {/* Extended Author Profile */}
          <div className="mt-8 border-t border-technic-border pt-6">
            <h3 className="text-base font-bold text-technic-text mb-4">Author Profile (Structured Data &amp; Bio Card)</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="tn-label">Author Type</label>
                <select
                  value={authorProfile.type}
                  onChange={(e) =>
                    setAuthorProfile((prev) => ({
                      ...prev,
                      type: e.target.value === "Organization" ? "Organization" : "Person",
                    }))
                  }
                  className="tn-input"
                >
                  <option value="Person">Person</option>
                  <option value="Organization">Organization</option>
                </select>
              </div>
              <div>
                <label className="tn-label">Author Role / Title</label>
                <input
                  value={authorProfile.role}
                  onChange={(e) => setAuthorProfile((prev) => ({ ...prev, role: e.target.value }))}
                  placeholder="Principal Security Architect"
                  className="tn-input"
                />
              </div>
              <div>
                <label className="tn-label">Author Profile URL</label>
                <input
                  type="url"
                  value={authorProfile.url}
                  onChange={(e) => setAuthorProfile((prev) => ({ ...prev, url: e.target.value }))}
                  placeholder="https://www.technictechnologies.tech/about"
                  className="tn-input"
                />
              </div>
              <div>
                <ImageUpload
                  label="Author Avatar"
                  value={authorProfile.avatar}
                  folder="blogs"
                  onChange={(url) => setAuthorProfile((prev) => ({ ...prev, avatar: url }))}
                />
              </div>
              <div className="md:col-span-2">
                <label className="tn-label">Short Author Bio</label>
                <textarea
                  rows={2}
                  value={authorProfile.bio}
                  onChange={(e) => setAuthorProfile((prev) => ({ ...prev, bio: e.target.value }))}
                  placeholder="Brief editorial bio shown at the bottom of the article"
                  className="tn-input"
                />
              </div>
            </div>
          </div>
        </div>

        {/* 2. Article Content */}
        <div className="bg-white border border-technic-border rounded-2xl shadow-tn-md p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <h2 className="text-xl font-bold text-technic-text">Article Content</h2>
            <span className="text-xs font-medium text-technic-muted">
              {wordCount} words • ~{readingMinutes} min read
            </span>
          </div>
          <div>
            <label className="tn-label">Markdown Content *</label>
            <textarea
              name="content"
              value={formData.content}
              onChange={handleChange}
              required
              rows={16}
              className="tn-input font-mono text-sm leading-relaxed"
              placeholder="## Section Heading&#10;&#10;Paragraph text with [internal link](/services/cloud)..."
            />
          </div>
        </div>

        {/* 3. Featured Image */}
        <div className="bg-white border border-technic-border rounded-2xl shadow-tn-md p-6">
          <h2 className="text-xl font-bold text-technic-text mb-6 flex items-center">
            <ImageIcon className="w-5 h-5 mr-2 text-technic-cyan-deep" /> Featured Image &amp; Metadata
          </h2>
          <div className="space-y-6">
            <ImageUpload
              label="Featured image"
              value={featuredImage.url}
              folder="blogs"
              onChange={(url) => setFeaturedImage((prev) => ({ ...prev, url }))}
              onUploadMeta={(meta) =>
                setFeaturedImage((prev) => ({
                  ...prev,
                  url: meta.url,
                  filename: meta.filename || prev.filename,
                  mimeType: meta.mimeType || prev.mimeType,
                  size: meta.size || prev.size,
                  width: meta.width || prev.width,
                  height: meta.height || prev.height,
                }))
              }
            />

            {(featuredImage.width || featuredImage.mimeType || featuredImage.size) && (
              <p className="text-xs text-technic-muted">
                Detected file info:{" "}
                {featuredImage.filename ? `${featuredImage.filename} • ` : ""}
                {featuredImage.width && featuredImage.height ? `${featuredImage.width}×${featuredImage.height}px • ` : ""}
                {featuredImage.mimeType ? `${featuredImage.mimeType} • ` : ""}
                {featuredImage.size ? `${Math.round(featuredImage.size / 1024)} KB` : ""}
              </p>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="tn-label">ALT Text *</label>
                <input
                  value={featuredImage.alt}
                  onChange={(e) => setFeaturedImage((prev) => ({ ...prev, alt: e.target.value }))}
                  placeholder="Descriptive ALT text (avoid repeating article title verbatim)"
                  className="tn-input"
                />
              </div>
              <div>
                <label className="tn-label">Image Title</label>
                <input
                  value={featuredImage.title}
                  onChange={(e) => setFeaturedImage((prev) => ({ ...prev, title: e.target.value }))}
                  className="tn-input"
                />
              </div>
              <div>
                <label className="tn-label">Caption</label>
                <input
                  value={featuredImage.caption}
                  onChange={(e) => setFeaturedImage((prev) => ({ ...prev, caption: e.target.value }))}
                  placeholder="Visible caption under the featured image"
                  className="tn-input"
                />
              </div>
              <div>
                <label className="tn-label">Credit / Attribution</label>
                <input
                  value={featuredImage.credit}
                  onChange={(e) => setFeaturedImage((prev) => ({ ...prev, credit: e.target.value }))}
                  className="tn-input"
                />
              </div>
              <div className="md:col-span-2">
                <label className="tn-label">Image Description (Structured Data)</label>
                <input
                  value={featuredImage.description}
                  onChange={(e) => setFeaturedImage((prev) => ({ ...prev, description: e.target.value }))}
                  className="tn-input"
                />
              </div>
            </div>
          </div>
        </div>

        {/* 4. Gallery Management */}
        <div className="bg-white border border-technic-border rounded-2xl shadow-tn-md p-6">
          <h2 className="text-xl font-bold text-technic-text mb-6 flex items-center">
            <ImageIcon className="w-5 h-5 mr-2 text-technic-cyan-deep" /> Gallery Images (Drag to Reorder)
          </h2>
          <GalleryManager items={gallery} onChange={setGallery} />
        </div>

        {/* 5. Video Management */}
        <div className="bg-white border border-technic-border rounded-2xl shadow-tn-md p-6">
          <h2 className="text-xl font-bold text-technic-text mb-6 flex items-center">
            <VideoIcon className="w-5 h-5 mr-2 text-technic-cyan-deep" /> Video &amp; VideoObject Metadata
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="md:col-span-2">
              <ImageUpload
                label="Upload Video (MP4 / WebM / MOV)"
                value={video.url}
                folder="blogs"
                accept="video/mp4,video/webm,video/quicktime"
                onChange={(url) => setVideo((prev) => ({ ...prev, url }))}
                onUploadMeta={(meta) =>
                  setVideo((prev) => ({
                    ...prev,
                    url: meta.url,
                    mimeType: meta.mimeType || prev.mimeType,
                    uploadDate: prev.uploadDate || new Date().toISOString().slice(0, 10),
                  }))
                }
              />
            </div>
            <div className="md:col-span-2">
              <label className="tn-label">Or Video URL (MP4 / YouTube / Vimeo)</label>
              <input
                type="url"
                value={video.url}
                onChange={(e) => setVideo((prev) => ({ ...prev, url: e.target.value }))}
                placeholder="https://..."
                className="tn-input"
              />
            </div>
            <div className="md:col-span-2">
              <ImageUpload
                label="Video Thumbnail / Poster Image"
                value={video.thumbnail}
                folder="blogs"
                onChange={(thumbnail) => setVideo((prev) => ({ ...prev, thumbnail }))}
              />
            </div>
            <div>
              <label className="tn-label">Video Title</label>
              <input
                value={video.title}
                onChange={(e) => setVideo((prev) => ({ ...prev, title: e.target.value }))}
                className="tn-input"
              />
            </div>
            <div>
              <label className="tn-label">Duration (ISO 8601 e.g. PT3M15S)</label>
              <input
                value={video.duration}
                onChange={(e) => setVideo((prev) => ({ ...prev, duration: e.target.value }))}
                placeholder="PT3M15S"
                className="tn-input"
              />
            </div>
            <div>
              <label className="tn-label">Video Upload Date</label>
              <input
                type="date"
                value={video.uploadDate}
                onChange={(e) => setVideo((prev) => ({ ...prev, uploadDate: e.target.value }))}
                className="tn-input"
              />
            </div>
            <div>
              <label className="tn-label">Video MIME Type</label>
              <input
                value={video.mimeType}
                onChange={(e) => setVideo((prev) => ({ ...prev, mimeType: e.target.value }))}
                placeholder="video/mp4"
                className="tn-input"
              />
            </div>
            <div className="md:col-span-2">
              <label className="tn-label">Video Description</label>
              <textarea
                rows={2}
                value={video.description}
                onChange={(e) => setVideo((prev) => ({ ...prev, description: e.target.value }))}
                className="tn-input"
              />
            </div>
            <div className="md:col-span-2">
              <label className="tn-label">Captions / VTT URL (Optional)</label>
              <input
                type="url"
                value={video.captionsUrl}
                onChange={(e) => setVideo((prev) => ({ ...prev, captionsUrl: e.target.value }))}
                placeholder="https://..."
                className="tn-input"
              />
            </div>
            <div className="md:col-span-2">
              <label className="tn-label">Transcript</label>
              <textarea
                rows={3}
                value={video.transcript}
                onChange={(e) => setVideo((prev) => ({ ...prev, transcript: e.target.value }))}
                placeholder="Accessible transcript of the video"
                className="tn-input"
              />
            </div>
          </div>
        </div>

        {/* 6. FAQs, References & Internal Linking */}
        <div className="bg-white border border-technic-border rounded-2xl shadow-tn-md p-6 space-y-8">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-technic-text flex items-center">
                <HelpCircle className="w-5 h-5 mr-2 text-technic-cyan-deep" /> Article FAQs (Optional)
              </h2>
              <button
                type="button"
                onClick={() => setFaqs((prev) => [...prev, { question: "", answer: "" }])}
                className="inline-flex items-center gap-1.5 rounded-lg border border-technic-border bg-white px-3 py-1.5 text-sm font-medium text-technic-text hover:border-technic-cyan"
              >
                <Plus className="w-4 h-4" /> Add FAQ
              </button>
            </div>
            {faqs.length === 0 ? (
              <p className="text-sm italic text-technic-muted">No FAQs added. Section stays hidden on public page when empty.</p>
            ) : (
              <div className="space-y-4">
                {faqs.map((faq, idx) => (
                  <div key={idx} className="rounded-xl border border-technic-border bg-technic-bg p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold uppercase text-technic-muted">FAQ #{idx + 1}</span>
                      <DeleteIconButton
                        onConfirm={() => setFaqs((prev) => prev.filter((_, i) => i !== idx))}
                        message="Remove this FAQ?"
                      />
                    </div>
                    <input
                      value={faq.question}
                      onChange={(e) =>
                        setFaqs((prev) => prev.map((row, i) => (i === idx ? { ...row, question: e.target.value } : row)))
                      }
                      placeholder="Question"
                      className="tn-input"
                    />
                    <textarea
                      rows={2}
                      value={faq.answer}
                      onChange={(e) =>
                        setFaqs((prev) => prev.map((row, i) => (i === idx ? { ...row, answer: e.target.value } : row)))
                      }
                      placeholder="Clear answer"
                      className="tn-input"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="border-t border-technic-border pt-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-technic-text flex items-center">
                <Link2 className="w-5 h-5 mr-2 text-technic-cyan-deep" /> References &amp; External Citations
              </h3>
              <button
                type="button"
                onClick={() => setReferences((prev) => [...prev, { label: "", url: "" }])}
                className="inline-flex items-center gap-1.5 rounded-lg border border-technic-border bg-white px-3 py-1.5 text-sm font-medium text-technic-text hover:border-technic-cyan"
              >
                <Plus className="w-4 h-4" /> Add Reference
              </button>
            </div>
            {references.length === 0 ? (
              <p className="text-sm italic text-technic-muted">No references added.</p>
            ) : (
              <div className="space-y-3">
                {references.map((ref, idx) => (
                  <div key={idx} className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
                    <input
                      value={ref.label}
                      onChange={(e) =>
                        setReferences((prev) => prev.map((row, i) => (i === idx ? { ...row, label: e.target.value } : row)))
                      }
                      placeholder="Reference title"
                      className="tn-input"
                    />
                    <input
                      value={ref.url}
                      onChange={(e) =>
                        setReferences((prev) => prev.map((row, i) => (i === idx ? { ...row, url: e.target.value } : row)))
                      }
                      placeholder="https://... or /services/..."
                      className="tn-input"
                    />
                    <DeleteIconButton
                      onConfirm={() => setReferences((prev) => prev.filter((_, i) => i !== idx))}
                      message="Remove this reference?"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>

          {(serviceChoices.length > 0 || productChoices.length > 0) && (
            <div className="border-t border-technic-border pt-6 grid grid-cols-1 md:grid-cols-2 gap-6">
              {serviceChoices.length > 0 && (
                <div>
                  <label className="tn-label">Related Services (Contextual CTA)</label>
                  <div className="space-y-2 max-h-40 overflow-y-auto rounded-xl border border-technic-border bg-technic-bg p-3">
                    {serviceChoices.map((service) => (
                      <label key={service.slug} className="flex items-center gap-2 text-sm text-technic-text cursor-pointer">
                        <input
                          type="checkbox"
                          checked={relatedServiceSlugs.includes(service.slug)}
                          onChange={() => toggleSlugSelection(service.slug, setRelatedServiceSlugs)}
                        />
                        <span>{service.label}</span>
                      </label>
                    ))}
                  </div>
                </div>
              )}

              {productChoices.length > 0 && (
                <div>
                  <label className="tn-label">Related Products (Contextual CTA)</label>
                  <div className="space-y-2 max-h-40 overflow-y-auto rounded-xl border border-technic-border bg-technic-bg p-3">
                    {productChoices.map((product) => (
                      <label key={product.slug} className="flex items-center gap-2 text-sm text-technic-text cursor-pointer">
                        <input
                          type="checkbox"
                          checked={relatedProductSlugs.includes(product.slug)}
                          onChange={() => toggleSlugSelection(product.slug, setRelatedProductSlugs)}
                        />
                        <span>{product.label}</span>
                      </label>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* 7. SEO & Social Settings */}
        <div className="bg-white border border-technic-border rounded-2xl shadow-tn-md p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-bold text-technic-text flex items-center">
              <Search className="w-5 h-5 mr-2 text-technic-cyan-deep" /> SEO &amp; Social Media Settings
            </h2>
            <button
              type="button"
              onClick={populateRecommendedSeo}
              className="inline-flex items-center gap-1.5 rounded-lg border border-technic-border bg-white px-3 py-1.5 text-sm font-medium text-technic-cyan-deep hover:border-technic-cyan"
            >
              <Wand2 className="w-4 h-4" /> Fill empty SEO fields
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <div className="flex items-center justify-between">
                <label className="tn-label">SEO Title</label>
                <span className="text-xs text-technic-muted">{seo.title.length} / ~60 chars</span>
              </div>
              <input
                value={seo.title}
                onChange={(e) => setSeo((prev) => ({ ...prev, title: e.target.value }))}
                placeholder="Without company suffix (auto-templated)"
                className="tn-input"
              />
            </div>

            <div>
              <label className="tn-label">Focus Keyword (Editorial Analysis)</label>
              <input
                value={seo.focusKeyword}
                onChange={(e) => setSeo((prev) => ({ ...prev, focusKeyword: e.target.value }))}
                placeholder="enterprise application security"
                className="tn-input"
              />
            </div>

            <div className="md:col-span-2">
              <div className="flex items-center justify-between">
                <label className="tn-label">SEO Meta Description</label>
                <span className="text-xs text-technic-muted">{seo.description.length} / ~160 chars</span>
              </div>
              <textarea
                rows={3}
                value={seo.description}
                onChange={(e) => setSeo((prev) => ({ ...prev, description: e.target.value }))}
                className="tn-input"
              />
            </div>

            <div>
              <label className="tn-label">Secondary Keywords (comma separated)</label>
              <input
                value={seo.secondaryKeywords}
                onChange={(e) => setSeo((prev) => ({ ...prev, secondaryKeywords: e.target.value }))}
                className="tn-input"
              />
            </div>

            <div>
              <label className="tn-label">Canonical URL (Optional override)</label>
              <input
                type="url"
                value={seo.canonicalUrl}
                onChange={(e) => setSeo((prev) => ({ ...prev, canonicalUrl: e.target.value }))}
                placeholder={`${SITE_BASE}/blog/${formData.slug || "slug"}`}
                className="tn-input"
              />
            </div>

            <div className="md:col-span-2 flex flex-wrap gap-6">
              <label className="inline-flex items-center gap-2 text-sm font-medium text-technic-text cursor-pointer">
                <input
                  type="checkbox"
                  checked={seo.noIndex}
                  onChange={(e) => setSeo((prev) => ({ ...prev, noIndex: e.target.checked }))}
                />
                <span>noindex (exclude from search engines &amp; sitemap)</span>
              </label>
              <label className="inline-flex items-center gap-2 text-sm font-medium text-technic-text cursor-pointer">
                <input
                  type="checkbox"
                  checked={seo.noFollow}
                  onChange={(e) => setSeo((prev) => ({ ...prev, noFollow: e.target.checked }))}
                />
                <span>nofollow</span>
              </label>
            </div>
          </div>

          <div className="border-t border-technic-border pt-6">
            <h3 className="text-lg font-bold text-technic-text mb-4 flex items-center">
              <Share2 className="w-4 h-4 mr-2 text-technic-cyan-deep" /> Open Graph &amp; Twitter/X Overrides
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="tn-label">Open Graph Title</label>
                <input
                  value={seo.ogTitle}
                  onChange={(e) => setSeo((prev) => ({ ...prev, ogTitle: e.target.value }))}
                  className="tn-input"
                />
              </div>
              <div>
                <label className="tn-label">Twitter Title</label>
                <input
                  value={seo.twitterTitle}
                  onChange={(e) => setSeo((prev) => ({ ...prev, twitterTitle: e.target.value }))}
                  className="tn-input"
                />
              </div>
              <div>
                <label className="tn-label">Open Graph Description</label>
                <textarea
                  rows={2}
                  value={seo.ogDescription}
                  onChange={(e) => setSeo((prev) => ({ ...prev, ogDescription: e.target.value }))}
                  className="tn-input"
                />
              </div>
              <div>
                <label className="tn-label">Twitter Description</label>
                <textarea
                  rows={2}
                  value={seo.twitterDescription}
                  onChange={(e) => setSeo((prev) => ({ ...prev, twitterDescription: e.target.value }))}
                  className="tn-input"
                />
              </div>
              <div>
                <ImageUpload
                  label="Open Graph Image"
                  value={seo.ogImage}
                  folder="blogs"
                  onChange={(ogImage) => setSeo((prev) => ({ ...prev, ogImage }))}
                />
              </div>
              <div>
                <ImageUpload
                  label="Twitter Image"
                  value={seo.twitterImage}
                  folder="blogs"
                  onChange={(twitterImage) => setSeo((prev) => ({ ...prev, twitterImage }))}
                />
              </div>
              <div>
                <label className="tn-label">Open Graph Image ALT</label>
                <input
                  value={seo.ogImageAlt}
                  onChange={(e) => setSeo((prev) => ({ ...prev, ogImageAlt: e.target.value }))}
                  className="tn-input"
                />
              </div>
              <div>
                <label className="tn-label">Twitter Image ALT</label>
                <input
                  value={seo.twitterImageAlt}
                  onChange={(e) => setSeo((prev) => ({ ...prev, twitterImageAlt: e.target.value }))}
                  className="tn-input"
                />
              </div>
            </div>
          </div>

          <SeoPreviews
            title={seo.title || formData.title}
            description={seo.description || formData.excerpt}
            url={previewUrl}
            ogTitle={seo.ogTitle}
            ogDescription={seo.ogDescription}
            ogImage={seo.ogImage || featuredImage.url}
            twitterTitle={seo.twitterTitle}
            twitterDescription={seo.twitterDescription}
            twitterImage={seo.twitterImage}
          />
        </div>

        {/* 8. Real-time Editorial SEO Analysis */}
        <SeoAnalysisPanel
          basic={formData}
          featuredImage={featuredImage}
          gallery={gallery}
          video={video}
          seo={seo}
          references={references}
          relatedServiceSlugs={relatedServiceSlugs}
          relatedProductSlugs={relatedProductSlugs}
        />

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="bg-brand-gradient text-white px-8 py-3 rounded-xl font-bold flex items-center hover:shadow-tn-sm transition-all disabled:opacity-50"
          >
            {saving ? "Saving..." : <><Save className="w-5 h-5 mr-2" /> Save Blog Post</>}
          </button>
        </div>
      </form>
    </div>
  );
}
