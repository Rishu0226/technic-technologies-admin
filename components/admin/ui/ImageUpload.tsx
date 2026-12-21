"use client";

import React, { useState } from "react";
import { ImagePlus, Loader2 } from "lucide-react";
import { uploadImage, type UploadedAssetMeta } from "../../../src/lib/upload";

type Folder = "blogs" | "products" | "services" | "solutions" | "media";

function readClientImageDimensions(file: File): Promise<{ width?: number; height?: number }> {
  if (!file.type.startsWith("image/") || typeof window === "undefined") {
    return Promise.resolve({});
  }
  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new window.Image();
    img.onload = () => {
      resolve({ width: img.naturalWidth || undefined, height: img.naturalHeight || undefined });
      URL.revokeObjectURL(objectUrl);
    };
    img.onerror = () => {
      resolve({});
      URL.revokeObjectURL(objectUrl);
    };
    img.src = objectUrl;
  });
}

export default function ImageUpload({
  label,
  value,
  folder,
  accept = "image/jpeg,image/png,image/webp,image/gif",
  onChange,
  onUploadMeta,
}: {
  label: string;
  value?: string;
  folder: Folder;
  accept?: string;
  onChange: (url: string) => void;
  onUploadMeta?: (meta: UploadedAssetMeta) => void;
}) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/") && !file.type.startsWith("video/")) {
      setError("Upload a JPG, PNG, WEBP, GIF, or video file.");
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setError("File must be 4 MB or smaller.");
      return;
    }

    setUploading(true);
    setError(null);
    try {
      const [uploaded, clientDims] = await Promise.all([
        uploadImage(file, folder),
        readClientImageDimensions(file),
      ]);
      const enrichedMeta: UploadedAssetMeta = {
        ...uploaded,
        filename: uploaded.filename || file.name,
        mimeType: uploaded.mimeType || file.type,
        size: uploaded.size || file.size,
        width: uploaded.width || clientDims.width,
        height: uploaded.height || clientDims.height,
      };
      onChange(enrichedMeta.url);
      onUploadMeta?.(enrichedMeta);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Image upload failed.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div>
      <label className="tn-label">{label}</label>
      <div className="flex items-start gap-4">
        {value && accept.startsWith("video/") ? (
          <video src={value} className="h-24 w-36 rounded-xl border border-technic-border bg-technic-bg" controls />
        ) : value ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={value} alt="" className="h-24 w-36 rounded-xl border border-technic-border object-cover bg-technic-bg" />
        ) : (
          <div className="h-24 w-36 rounded-xl border border-dashed border-technic-border bg-technic-bg" />
        )}
        <div className="flex-1">
          <label className="inline-flex items-center gap-2 rounded-xl border border-technic-border bg-white px-4 py-2.5 text-sm font-medium text-technic-text cursor-pointer hover:border-technic-cyan">
            {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4 text-technic-cyan-deep" />}
            {uploading ? "Uploading..." : accept.startsWith("video/") ? "Upload video" : "Upload image"}
            <input type="file" accept={accept} className="sr-only" onChange={onFile} disabled={uploading} />
          </label>
          {value && (
            <div className="mt-2 flex items-center gap-3">
              <p className="break-all text-xs text-technic-muted">{value}</p>
              <button type="button" onClick={() => onChange("")} className="shrink-0 text-sm font-medium text-technic-error">
                Remove
              </button>
            </div>
          )}
          {error && <p className="mt-2 text-sm text-technic-error">{error}</p>}
        </div>
      </div>
    </div>
  );
}
