/**
 * Central configuration for the plumber registration form.
 *
 * Limits are read from NEXT_PUBLIC_* environment variables so the same values
 * are available in the browser (for instant feedback) and on the server (for
 * authoritative validation). Defaults are intentionally conservative.
 */

function positiveInt(raw: string | undefined, fallback: number): number {
  const parsed = Number.parseInt(raw ?? "", 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

/**
 * Attachments travel with the submission to the email API, and the host
 * (Vercel) caps a request body at 4.5 MB, so the total stays at 4 MB.
 */
export const MAX_FILES = positiveInt(process.env.NEXT_PUBLIC_MAX_FILES, 8);
export const MAX_FILE_MB = positiveInt(process.env.NEXT_PUBLIC_MAX_FILE_MB, 4);
export const MAX_TOTAL_MB = positiveInt(process.env.NEXT_PUBLIC_MAX_TOTAL_MB, 4);

export const MAX_FILE_BYTES = MAX_FILE_MB * 1024 * 1024;
export const MAX_TOTAL_BYTES = MAX_TOTAL_MB * 1024 * 1024;

export const NZ_TIME_ZONE = "Pacific/Auckland";

export const ALLOWED_FILE_TYPES = {
  "image/jpeg": { extension: "jpg", extensions: ["jpg", "jpeg"], label: "JPG" },
  "image/png": { extension: "png", extensions: ["png"], label: "PNG" },
  "image/webp": { extension: "webp", extensions: ["webp"], label: "WEBP" },
  "application/pdf": { extension: "pdf", extensions: ["pdf"], label: "PDF" },
} as const;

export type AllowedMimeType = keyof typeof ALLOWED_FILE_TYPES;

export const ACCEPTED_MIME_TYPES = Object.keys(
  ALLOWED_FILE_TYPES,
) as AllowedMimeType[];

export const ACCEPT_ATTRIBUTE = [
  ...ACCEPTED_MIME_TYPES,
  ".jpg",
  ".jpeg",
  ".png",
  ".webp",
  ".pdf",
].join(",");

export const FILE_FORMAT_LABEL = "JPG, PNG, WEBP or PDF";

export function isAllowedMimeType(value: string): value is AllowedMimeType {
  return value in ALLOWED_FILE_TYPES;
}
