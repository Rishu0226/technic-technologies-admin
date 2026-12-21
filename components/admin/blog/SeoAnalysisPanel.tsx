"use client";

import React from "react";
import { AlertCircle, CheckCircle2, Info } from "lucide-react";
import type {
  BlogBasicState,
  BlogImageMetaState,
  BlogReferenceItem,
  BlogSeoState,
  BlogVideoMetaState,
} from "./types";

interface SeoCheckItem {
  id: string;
  label: string;
  passed: boolean;
  suggestion: string;
}

interface SeoAnalysisPanelProps {
  basic: BlogBasicState;
  featuredImage: BlogImageMetaState;
  gallery: BlogImageMetaState[];
  video: BlogVideoMetaState;
  seo: BlogSeoState;
  references: BlogReferenceItem[];
  relatedServiceSlugs: string[];
  relatedProductSlugs: string[];
}

export default function SeoAnalysisPanel({
  basic,
  featuredImage,
  gallery,
  video,
  seo,
  references,
  relatedServiceSlugs,
  relatedProductSlugs,
}: SeoAnalysisPanelProps) {
  const effectiveTitle = (seo.title || basic.title).trim();
  const effectiveDesc = (seo.description || basic.excerpt).trim();
  const focus = seo.focusKeyword.trim().toLowerCase();
  const contentText = basic.content.trim();
  const wordCount = contentText ? contentText.split(/\s+/).filter(Boolean).length : 0;

  const hasSubheadings = /(^|\n)#{2,3}\s+.+|<h[23]\b/i.test(contentText);
  const hasEmbeddedH1 = /(^|\n)#\s+.+|<h1\b/i.test(contentText);
  const hasInternalLinks =
    /\]\(\/[^)]+\)|href="\/[^"]+"/i.test(contentText) ||
    references.some((r) => r.url.trim().startsWith("/")) ||
    relatedServiceSlugs.length > 0 ||
    relatedProductSlugs.length > 0;
  const hasExternalRefs =
    /\]\(https?:\/\/[^)]+\)|href="https?:\/\//i.test(contentText) ||
    references.some((r) => /^https?:\/\//i.test(r.url.trim()));

  const galleryAlts = gallery.map((g) => g.alt.trim().toLowerCase()).filter(Boolean);
  const duplicateGalleryAlt = new Set(galleryAlts).size !== galleryAlts.length;
  const missingGalleryAlt = gallery.some((g) => !g.alt.trim());

  let canonicalValid = true;
  if (seo.canonicalUrl.trim()) {
    try {
      const parsed = new URL(seo.canonicalUrl.trim());
      canonicalValid = parsed.protocol === "http:" || parsed.protocol === "https:";
    } catch {
      canonicalValid = false;
    }
  }

  const focusRelevant =
    !focus ||
    (effectiveTitle.toLowerCase().includes(focus) &&
      (effectiveDesc.toLowerCase().includes(focus) || contentText.toLowerCase().includes(focus)));

  const videoEligible =
    !video.url.trim() || Boolean(video.title.trim() && (video.thumbnail.trim() || featuredImage.url.trim()));

  const checks: SeoCheckItem[] = [
    {
      id: "seo-title",
      label: "SEO Title",
      passed: Boolean(seo.title.trim()) && seo.title.trim().length >= 30 && seo.title.trim().length <= 65,
      suggestion: "Add a clear SEO title (guideline: ~50–60 characters).",
    },
    {
      id: "meta-desc",
      label: "Meta Description",
      passed: Boolean(seo.description.trim()) && seo.description.trim().length >= 100 && seo.description.trim().length <= 165,
      suggestion: "Write a descriptive meta description (guideline: ~140–160 characters).",
    },
    {
      id: "slug",
      label: "URL Slug",
      passed: /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(basic.slug.trim()),
      suggestion: "Use a clean lowercase hyphenated URL slug.",
    },
    {
      id: "focus-kw",
      label: "Focus Keyword Relevance",
      passed: Boolean(focus) && focusRelevant,
      suggestion: "Set an editorial focus keyword and reflect it naturally in title, description, and body.",
    },
    {
      id: "headings",
      label: "Heading Hierarchy",
      passed: hasSubheadings && !hasEmbeddedH1,
      suggestion: hasEmbeddedH1
        ? "Replace # H1 in body markdown with ## or ### so the page keeps a single H1."
        : "Structure content with ## and ### subheadings for table-of-contents and readability.",
    },
    {
      id: "content-length",
      label: `Article Completeness (${wordCount} words)`,
      passed: wordCount >= 300,
      suggestion: "Aim for at least 300+ words of original, thorough technical content.",
    },
    {
      id: "featured-image",
      label: "Featured Image",
      passed: Boolean(featuredImage.url.trim()),
      suggestion: "Upload or link a featured image.",
    },
    {
      id: "featured-alt",
      label: "Featured Image ALT Text",
      passed: !featuredImage.url.trim() || Boolean(featuredImage.alt.trim()),
      suggestion: "Add descriptive ALT text for the featured image.",
    },
    {
      id: "gallery-alt",
      label: "Unique Gallery ALT Text",
      passed: !missingGalleryAlt && !duplicateGalleryAlt,
      suggestion: missingGalleryAlt
        ? "Provide ALT text for every gallery image."
        : "Give each gallery image its own unique descriptive ALT text.",
    },
    {
      id: "internal-links",
      label: "Internal Links / Offerings",
      passed: hasInternalLinks,
      suggestion: "Link relevant services, products, or internal routes in the article or CTA.",
    },
    {
      id: "external-refs",
      label: "External References",
      passed: hasExternalRefs,
      suggestion: "Include credible external references or citations where helpful.",
    },
    {
      id: "canonical",
      label: "Canonical URL Validity",
      passed: canonicalValid,
      suggestion: "Leave blank to auto-generate or enter a valid https:// canonical URL.",
    },
    {
      id: "og-image",
      label: "Open Graph Social Image",
      passed: Boolean((seo.ogImage || featuredImage.url).trim()),
      suggestion: "Provide an Open Graph image or featured image for social sharing.",
    },
    {
      id: "status-index",
      label: "Publish Status & Indexability",
      passed: basic.status === "Published" && !seo.noIndex,
      suggestion:
        basic.status !== "Published"
          ? "Article is currently Draft (not publicly indexed)."
          : "Article is marked noindex.",
    },
    {
      id: "structured-data",
      label: "Structured Data Eligibility",
      passed: Boolean(basic.title.trim() && basic.excerpt.trim() && basic.author.trim() && videoEligible),
      suggestion: "Ensure title, excerpt, author, and any video metadata (title + thumbnail) are filled.",
    },
  ];

  const passedCount = checks.filter((c) => c.passed).length;
  const score = Math.round((passedCount / checks.length) * 100);

  return (
    <div className="rounded-2xl border border-technic-border bg-white p-6 shadow-tn-md">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-technic-border pb-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-technic-cyan-deep">
            Editorial Readiness
          </p>
          <h2 className="mt-0.5 text-lg font-bold text-technic-text">
            Internal Editorial Quality Score
          </h2>
        </div>
        <div
          className={`rounded-xl px-4 py-2 text-lg font-bold ${
            score >= 80
              ? "bg-technic-success-soft text-technic-success"
              : score >= 50
                ? "bg-technic-orange-soft text-technic-orange-deep"
                : "bg-technic-error-soft text-technic-error"
          }`}
        >
          {score}/100
        </div>
      </div>

      <p className="mt-3 flex items-start gap-2 text-xs text-technic-muted">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-technic-cyan-deep" aria-hidden="true" />
        <span>
          Internal editorial checklist only — not an official Google score or ranking guarantee.
        </span>
      </p>

      <ul className="mt-4 space-y-2.5">
        {checks.map((check) => (
          <li
            key={check.id}
            className="flex items-start gap-2.5 rounded-xl border border-technic-border bg-technic-bg p-3 text-sm"
          >
            {check.passed ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-technic-success" aria-hidden="true" />
            ) : (
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-technic-orange-deep" aria-hidden="true" />
            )}
            <div>
              <p className="font-medium text-technic-text">{check.label}</p>
              {!check.passed && <p className="mt-0.5 text-xs text-technic-secondary">{check.suggestion}</p>}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
