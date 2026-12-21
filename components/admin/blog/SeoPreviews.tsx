"use client";

import React, { useState } from "react";
import { Globe, Monitor, Share2, Smartphone } from "lucide-react";

interface SeoPreviewsProps {
  title: string;
  description: string;
  url: string;
  ogTitle: string;
  ogDescription: string;
  ogImage: string;
  twitterTitle: string;
  twitterDescription: string;
  twitterImage: string;
}

export default function SeoPreviews({
  title,
  description,
  url,
  ogTitle,
  ogDescription,
  ogImage,
  twitterTitle,
  twitterDescription,
  twitterImage,
}: SeoPreviewsProps) {
  const [serpMode, setSerpMode] = useState<"desktop" | "mobile">("desktop");
  const [socialTab, setSocialTab] = useState<"og" | "twitter">("og");

  const displaySerpTitle = title ? `${title} | Technic Technologies` : "Article Title | Technic Technologies";
  const displaySerpDesc = description || "Add a meta description to preview how this article appears in search results.";
  const displaySocialTitle = socialTab === "og" ? ogTitle || title : twitterTitle || ogTitle || title;
  const displaySocialDesc = socialTab === "og" ? ogDescription || description : twitterDescription || ogDescription || description;
  const displaySocialImg = socialTab === "og" ? ogImage : twitterImage || ogImage;

  return (
    <div className="space-y-6">
      {/* SERP Preview */}
      <div className="rounded-2xl border border-technic-border bg-technic-bg p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-technic-text">
            <Globe className="h-4 w-4 text-technic-cyan-deep" aria-hidden="true" />
            <span>Google Search Preview</span>
          </div>
          <div className="inline-flex rounded-lg border border-technic-border bg-white p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setSerpMode("desktop")}
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-medium ${
                serpMode === "desktop" ? "bg-technic-cyan-soft text-technic-cyan-deep" : "text-technic-muted"
              }`}
            >
              <Monitor className="h-3.5 w-3.5" aria-hidden="true" /> Desktop
            </button>
            <button
              type="button"
              onClick={() => setSerpMode("mobile")}
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-medium ${
                serpMode === "mobile" ? "bg-technic-cyan-soft text-technic-cyan-deep" : "text-technic-muted"
              }`}
            >
              <Smartphone className="h-3.5 w-3.5" aria-hidden="true" /> Mobile
            </button>
          </div>
        </div>

        <div
          className={`rounded-xl border border-technic-border bg-white p-4 ${
            serpMode === "mobile" ? "max-w-sm" : "w-full"
          }`}
        >
          <p className="truncate text-xs text-technic-muted">{url}</p>
          <p className="mt-1 line-clamp-1 text-lg font-medium text-technic-cyan-deep">
            {displaySerpTitle}
          </p>
          <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-technic-secondary">
            {displaySerpDesc}
          </p>
        </div>
      </div>

      {/* Social Preview */}
      <div className="rounded-2xl border border-technic-border bg-technic-bg p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-technic-text">
            <Share2 className="h-4 w-4 text-technic-cyan-deep" aria-hidden="true" />
            <span>Social Share Preview</span>
          </div>
          <div className="inline-flex rounded-lg border border-technic-border bg-white p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setSocialTab("og")}
              className={`rounded-md px-2.5 py-1 font-medium ${
                socialTab === "og" ? "bg-technic-cyan-soft text-technic-cyan-deep" : "text-technic-muted"
              }`}
            >
              Open Graph
            </button>
            <button
              type="button"
              onClick={() => setSocialTab("twitter")}
              className={`rounded-md px-2.5 py-1 font-medium ${
                socialTab === "twitter" ? "bg-technic-cyan-soft text-technic-cyan-deep" : "text-technic-muted"
              }`}
            >
              X / Twitter
            </button>
          </div>
        </div>

        <div className="max-w-md overflow-hidden rounded-xl border border-technic-border bg-white">
          <div className="aspect-[1200/630] w-full bg-technic-cyan-soft flex items-center justify-center overflow-hidden">
            {displaySocialImg ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={displaySocialImg} alt="" className="h-full w-full object-cover" />
            ) : (
              <span className="text-xs text-technic-muted">No social preview image set</span>
            )}
          </div>
          <div className="p-4">
            <p className="text-[11px] uppercase tracking-wider text-technic-muted">
              technictechnologies.tech
            </p>
            <p className="mt-1 line-clamp-1 font-semibold text-technic-text">
              {displaySocialTitle || "Untitled Article"}
            </p>
            <p className="mt-1 line-clamp-2 text-xs text-technic-secondary">
              {displaySocialDesc || "Article description preview"}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
