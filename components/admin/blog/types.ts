export interface BlogImageMetaState {
  url: string;
  filename: string;
  alt: string;
  title: string;
  caption: string;
  description: string;
  width?: number;
  height?: number;
  mimeType: string;
  size?: number;
  credit: string;
  order: number;
}

export interface BlogVideoMetaState {
  url: string;
  title: string;
  description: string;
  thumbnail: string;
  duration: string;
  uploadDate: string;
  transcript: string;
  captionsUrl: string;
  mimeType: string;
}

export interface BlogAuthorProfileState {
  name: string;
  type: "Person" | "Organization";
  role: string;
  bio: string;
  avatar: string;
  url: string;
}

export interface BlogFaqItem {
  question: string;
  answer: string;
}

export interface BlogReferenceItem {
  label: string;
  url: string;
}

export interface BlogSeoState {
  title: string;
  description: string;
  focusKeyword: string;
  secondaryKeywords: string;
  canonicalUrl: string;
  noIndex: boolean;
  noFollow: boolean;
  ogTitle: string;
  ogDescription: string;
  ogImage: string;
  ogImageAlt: string;
  twitterTitle: string;
  twitterDescription: string;
  twitterImage: string;
  twitterImageAlt: string;
}

export interface BlogBasicState {
  title: string;
  subtitle: string;
  slug: string;
  excerpt: string;
  content: string;
  author: string;
  category: string;
  status: "Draft" | "Published";
  publishedAt: string;
}

export function emptyImageMeta(order = 0): BlogImageMetaState {
  return {
    url: "",
    filename: "",
    alt: "",
    title: "",
    caption: "",
    description: "",
    mimeType: "",
    credit: "",
    order,
  };
}

export function emptyVideoMeta(): BlogVideoMetaState {
  return {
    url: "",
    title: "",
    description: "",
    thumbnail: "",
    duration: "",
    uploadDate: "",
    transcript: "",
    captionsUrl: "",
    mimeType: "",
  };
}

export function toDateInputValue(value?: string | null): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toISOString().slice(0, 10);
}

export function slugifyBlogTitle(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/['"]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function parseImageFromApi(
  raw: unknown,
  meta: unknown,
  order = 0,
): BlogImageMetaState {
  const m = (meta && typeof meta === "object" ? meta : {}) as Record<string, unknown>;
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const url =
    (typeof m.url === "string" && m.url.trim()) ||
    (typeof r.url === "string" && r.url.trim()) ||
    (typeof raw === "string" ? raw.trim() : "");

  return {
    url,
    filename: String(m.filename ?? r.filename ?? ""),
    alt: String(m.alt ?? r.alt ?? ""),
    title: String(m.title ?? r.title ?? ""),
    caption: String(m.caption ?? r.caption ?? ""),
    description: String(m.description ?? r.description ?? ""),
    width: typeof (m.width ?? r.width) === "number" ? Number(m.width ?? r.width) : undefined,
    height: typeof (m.height ?? r.height) === "number" ? Number(m.height ?? r.height) : undefined,
    mimeType: String(m.mimeType ?? r.mimeType ?? ""),
    size: typeof (m.size ?? r.size) === "number" ? Number(m.size ?? r.size) : undefined,
    credit: String(m.credit ?? r.credit ?? ""),
    order: typeof (m.order ?? r.order) === "number" ? Number(m.order ?? r.order) : order,
  };
}
