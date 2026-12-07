import { z } from "zod";
import {
  getClientIp,
  isSameOrigin,
  jsonResponse,
  rateLimit,
} from "@/lib/api";
import {
  MAX_FILES,
  MAX_TOTAL_BYTES,
  MAX_TOTAL_MB,
  STORAGE_BUCKET,
} from "@/lib/form-config";
import {
  createStoragePath,
  formatFileSize,
  resolveMimeType,
  sanitiseFileName,
  validateFileMetadata,
  type SignedFile,
} from "@/lib/files";
import { ConfigurationError, getSupabaseAdmin } from "@/lib/supabase/admin";
import { createSubmissionToken } from "@/lib/upload-token";

export const runtime = "nodejs";

const requestSchema = z.object({
  files: z
    .array(
      z.object({
        name: z.string().min(1).max(255),
        type: z.string().max(100),
        size: z.number().int().positive(),
      }),
    )
    .max(30),
  honeypot: z.string().max(500).optional().default(""),
});

export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return jsonResponse({ error: "This request was blocked." }, 403);
  }

  const limit = rateLimit(`uploads:${getClientIp(request)}`, 12, 10 * 60 * 1000);
  if (!limit.allowed) {
    return jsonResponse(
      { error: "Too many upload attempts. Please wait a few minutes and try again." },
      429,
      { "Retry-After": String(limit.retryAfterSeconds) },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: "Invalid request." }, 400);
  }

  const parsed = requestSchema.safeParse(body);
  if (!parsed.success) {
    return jsonResponse({ error: "Invalid file upload request." }, 400);
  }

  // Honeypot: a hidden field real customers never fill in.
  if (parsed.data.honeypot.trim()) {
    return jsonResponse({ error: "We couldn't process this request." }, 400);
  }

  const files = parsed.data.files;

  if (files.length > MAX_FILES) {
    return jsonResponse(
      { error: `You can attach up to ${MAX_FILES} files.` },
      400,
    );
  }

  let totalBytes = 0;
  const signedFiles: SignedFile[] = [];

  for (const file of files) {
    const error = validateFileMetadata(file);
    if (error) return jsonResponse({ error }, 400);

    const mime = resolveMimeType(file);
    if (!mime) return jsonResponse({ error: "Unsupported file type." }, 400);

    totalBytes += file.size;
    if (totalBytes > MAX_TOTAL_BYTES) {
      return jsonResponse(
        {
          error: `Attachments cannot exceed ${MAX_TOTAL_MB} MB in total (${formatFileSize(totalBytes)} selected).`,
        },
        400,
      );
    }

    signedFiles.push({
      path: createStoragePath(mime),
      name: sanitiseFileName(file.name),
      type: mime,
      size: file.size,
    });
  }

  try {
    const supabase = getSupabaseAdmin();
    const bucket = supabase.storage.from(STORAGE_BUCKET);

    const urls = await Promise.all(
      signedFiles.map(async (file) => {
        const { data, error } = await bucket.createSignedUploadUrl(file.path, {
          upsert: false,
        });
        if (error || !data?.token) {
          throw new Error(error?.message ?? "Could not create a signed upload URL.");
        }
        return { path: file.path, token: data.token };
      }),
    );

    return jsonResponse({
      uploads: urls,
      submissionToken: createSubmissionToken(signedFiles),
    });
  } catch (error) {
    if (error instanceof ConfigurationError) {
      console.error("[uploads] configuration error:", error.message);
      return jsonResponse(
        {
          error:
            "Online enquiries are temporarily unavailable. Please try again shortly.",
        },
        503,
      );
    }

    console.error("[uploads] failed to sign uploads:", error);
    return jsonResponse(
      { error: "We couldn't prepare your files for upload. Please try again." },
      502,
    );
  }
}
