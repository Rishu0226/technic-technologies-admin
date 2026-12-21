"use client";

import React, { useState } from "react";
import { ArrowDown, ArrowUp, GripVertical } from "lucide-react";
import ImageUpload from "../ui/ImageUpload";
import { DeleteIconButton } from "../ui/ConfirmDialog";
import type { BlogImageMetaState } from "./types";

interface GalleryManagerProps {
  items: BlogImageMetaState[];
  onChange: React.Dispatch<React.SetStateAction<BlogImageMetaState[]>>;
}

export default function GalleryManager({ items, onChange }: GalleryManagerProps) {
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [manualUrl, setManualUrl] = useState("");

  const addFromUpload = (url: string, meta?: { filename?: string; mimeType?: string; size?: number; width?: number; height?: number }) => {
    if (!url) return;
    onChange((prev) => [
      ...prev,
      {
        url,
        filename: meta?.filename || "",
        alt: "",
        title: "",
        caption: "",
        description: "",
        width: meta?.width,
        height: meta?.height,
        mimeType: meta?.mimeType || "",
        size: meta?.size,
        credit: "",
        order: prev.length,
      },
    ]);
  };

  const addManualUrl = () => {
    const trimmed = manualUrl.trim();
    if (!trimmed) return;
    addFromUpload(trimmed);
    setManualUrl("");
  };

  const updateField = (index: number, field: keyof BlogImageMetaState, value: string | number | undefined) => {
    onChange((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, [field]: value } : item)),
    );
  };

  const moveItem = (fromIndex: number, toIndex: number) => {
    if (toIndex < 0 || toIndex >= items.length || fromIndex === toIndex) return;
    onChange((prev) => {
      const next = [...prev];
      const [moved] = next.splice(fromIndex, 1);
      next.splice(toIndex, 0, moved);
      return next.map((item, idx) => ({ ...item, order: idx }));
    });
  };

  const removeItem = (index: number) => {
    onChange((prev) =>
      prev.filter((_, idx) => idx !== index).map((item, idx) => ({ ...item, order: idx })),
    );
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <ImageUpload
          label="Upload gallery image"
          folder="blogs"
          onChange={() => {}}
          onUploadMeta={(meta) => addFromUpload(meta.url, meta)}
        />
        <div>
          <label className="tn-label">Or add gallery image by URL</label>
          <div className="flex gap-2">
            <input
              type="url"
              value={manualUrl}
              onChange={(e) => setManualUrl(e.target.value)}
              placeholder="https://..."
              className="tn-input"
            />
            <button
              type="button"
              onClick={addManualUrl}
              className="shrink-0 rounded-lg border border-technic-border bg-white px-4 py-2 text-sm font-medium text-technic-text hover:border-technic-cyan hover:text-technic-cyan-deep"
            >
              Add URL
            </button>
          </div>
        </div>
      </div>

      {items.length === 0 ? (
        <p className="text-sm italic text-technic-muted">No gallery images added.</p>
      ) : (
        <div className="space-y-4">
          {items.map((item, idx) => (
            <div
              key={`${item.url}-${idx}`}
              draggable
              onDragStart={() => setDragIndex(idx)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => {
                if (dragIndex !== null) {
                  moveItem(dragIndex, idx);
                  setDragIndex(null);
                }
              }}
              onDragEnd={() => setDragIndex(null)}
              className={`rounded-2xl border p-4 transition-colors ${
                dragIndex === idx
                  ? "border-technic-cyan bg-technic-cyan-soft/40"
                  : "border-technic-border bg-technic-bg"
              }`}
            >
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-technic-muted">
                  <GripVertical className="h-4 w-4 cursor-grab text-technic-cyan-deep" aria-hidden="true" />
                  <span>Image #{idx + 1} (Order {idx + 1})</span>
                  {item.width && item.height ? (
                    <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-medium text-technic-secondary border border-technic-border">
                      {item.width}×{item.height}
                    </span>
                  ) : null}
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => moveItem(idx, idx - 1)}
                    disabled={idx === 0}
                    className="rounded-lg border border-technic-border bg-white p-1.5 text-technic-secondary hover:border-technic-cyan disabled:opacity-40"
                    title="Move up"
                  >
                    <ArrowUp className="h-4 w-4" aria-hidden="true" />
                    <span className="sr-only">Move up</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => moveItem(idx, idx + 1)}
                    disabled={idx === items.length - 1}
                    className="rounded-lg border border-technic-border bg-white p-1.5 text-technic-secondary hover:border-technic-cyan disabled:opacity-40"
                    title="Move down"
                  >
                    <ArrowDown className="h-4 w-4" aria-hidden="true" />
                    <span className="sr-only">Move down</span>
                  </button>
                  <DeleteIconButton
                    onConfirm={() => removeItem(idx)}
                    message="Remove this gallery image?"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
                <div className="md:col-span-4 space-y-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.url}
                    alt={item.alt || `Gallery preview ${idx + 1}`}
                    className="h-32 w-full rounded-xl border border-technic-border bg-white object-cover"
                  />
                  <ImageUpload
                    label="Replace image"
                    folder="blogs"
                    onChange={(newUrl) => {
                      if (newUrl) updateField(idx, "url", newUrl);
                    }}
                    onUploadMeta={(meta) => {
                      onChange((prev) =>
                        prev.map((row, rowIdx) =>
                          rowIdx === idx
                            ? {
                                ...row,
                                url: meta.url,
                                filename: meta.filename || row.filename,
                                mimeType: meta.mimeType || row.mimeType,
                                size: meta.size || row.size,
                                width: meta.width || row.width,
                                height: meta.height || row.height,
                              }
                            : row,
                        ),
                      );
                    }}
                  />
                </div>

                <div className="md:col-span-8 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label className="tn-label">Image URL</label>
                    <input
                      value={item.url}
                      onChange={(e) => updateField(idx, "url", e.target.value)}
                      className="tn-input text-xs"
                    />
                  </div>
                  <div>
                    <label className="tn-label">ALT Text *</label>
                    <input
                      value={item.alt}
                      onChange={(e) => updateField(idx, "alt", e.target.value)}
                      placeholder="Describe what the image shows"
                      className="tn-input"
                    />
                  </div>
                  <div>
                    <label className="tn-label">Image Title</label>
                    <input
                      value={item.title}
                      onChange={(e) => updateField(idx, "title", e.target.value)}
                      placeholder="Editorial image title"
                      className="tn-input"
                    />
                  </div>
                  <div>
                    <label className="tn-label">Caption</label>
                    <input
                      value={item.caption}
                      onChange={(e) => updateField(idx, "caption", e.target.value)}
                      placeholder="Visible caption under image"
                      className="tn-input"
                    />
                  </div>
                  <div>
                    <label className="tn-label">Credit</label>
                    <input
                      value={item.credit}
                      onChange={(e) => updateField(idx, "credit", e.target.value)}
                      placeholder="Source / Photographer"
                      className="tn-input"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="tn-label">Description</label>
                    <input
                      value={item.description}
                      onChange={(e) => updateField(idx, "description", e.target.value)}
                      placeholder="Extended image context for structured data"
                      className="tn-input"
                    />
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
