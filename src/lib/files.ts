import {
  ALLOWED_FILE_TYPES,
  ACCEPTED_MIME_TYPES,
  MAX_FILE_BYTES,
  MAX_FILE_MB,
  MAX_FILES,
  MAX_TOTAL_BYTES,
  MAX_TOTAL_MB,
  isAllowedMimeType,
  type AllowedMimeType,
} from "./form-config";

export type FileMetadata = {
  name: string;
  type: string;
  size: number;
};

export type SignedFile = {
  path: string;
  name: string;
  type: AllowedMimeType;
  size: number;
};

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function getFileExtension(name: string): string {
  const clean = name.split(/[\\/]/).pop() ?? name;
  const index = clean.lastIndexOf(".");
  return index > -1 ? clean.slice(index + 1).toLowerCase() : "";
}

export function sanitiseFileName(name: string): string {
  return name
    .split(/[\\/]/)
    .pop()!
    .replace(/[\u0000-\u001f\u007f]/g, "")
    .trim()
    .slice(0, 180);
}

/**
 * Browsers occasionally report image/jpg or an empty type. Resolve to one of
 * our four allowed MIME types using the file extension as a fallback.
 */
function allowedExtensions(mime: AllowedMimeType): readonly string[] {
  return ALLOWED_FILE_TYPES[mime].extensions;
}

export function resolveMimeType(file: FileMetadata): AllowedMimeType | null {
  const reported = file.type.toLowerCase();
  if (reported === "image/jpg") return "image/jpeg";
  if (isAllowedMimeType(reported)) return reported;

  if (reported && reported !== "application/octet-stream") return null;

  const extension = getFileExtension(file.name);
  const match = ACCEPTED_MIME_TYPES.find((mime) =>
    allowedExtensions(mime).includes(extension),
  );
  return match ?? null;
}

export function validateFileMetadata(file: FileMetadata): string | null {
  if (!file.name.trim()) return "A file is missing a name.";
  if (file.name.length > 255) return "One file name is too long (maximum 255 characters).";
  if (!Number.isFinite(file.size) || file.size <= 0) return `${file.name} is empty.`;

  const mime = resolveMimeType(file);
  if (!mime) {
    return `${file.name}: use ${Object.values(ALLOWED_FILE_TYPES)
      .map((entry) => entry.label)
      .join(", ")} files only.`;
  }

  const extension = getFileExtension(file.name);
  if (!allowedExtensions(mime).includes(extension)) {
    return `${file.name}: the file type does not match its extension.`;
  }

  if (file.size > MAX_FILE_BYTES) {
    return `${file.name} is too large (maximum ${MAX_FILE_MB} MB per file).`;
  }

  return null;
}

/** Client-side batch validation, returns a single readable message or null. */
export function validateFileBatch(files: FileMetadata[]): string | null {
  if (files.length > MAX_FILES) {
    return `You can attach up to ${MAX_FILES} files.`;
  }

  let total = 0;
  for (const file of files) {
    const error = validateFileMetadata(file);
    if (error) return error;
    total += file.size;
  }

  if (total > MAX_TOTAL_BYTES) {
    return `Your attachments total ${formatFileSize(total)}. The maximum is ${MAX_TOTAL_MB} MB.`;
  }

  return null;
}

/** Storage keys contain no customer data, only a random ID and extension. */
export function createStoragePath(mime: AllowedMimeType, date = new Date()): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  return `${year}/${month}/${crypto.randomUUID()}.${ALLOWED_FILE_TYPES[mime].extension}`;
}

export function isSafeStoragePath(path: string): boolean {
  return /^\d{4}\/\d{2}\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp|pdf)$/i.test(
    path,
  );
}
