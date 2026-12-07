import { createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import {
  isSafeStoragePath,
  validateFileMetadata,
  type SignedFile,
} from "./files";
import { MAX_FILES, isAllowedMimeType } from "./form-config";

const TOKEN_TTL_MS = 60 * 60 * 1000; // 1 hour

const claimsSchema = z.object({
  v: z.literal(1),
  exp: z.number(),
  files: z
    .array(
      z.object({
        path: z.string(),
        name: z.string().min(1).max(255),
        type: z.string().min(1).max(100),
        size: z.number().int().positive(),
      }),
    )
    .max(MAX_FILES),
});

function signingSecret(): string {
  const secret =
    process.env.UPLOAD_SIGNING_SECRET ??
    process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!secret) {
    throw new Error(
      "Missing UPLOAD_SIGNING_SECRET (or SUPABASE_SERVICE_ROLE_KEY) for upload tokens.",
    );
  }

  return secret;
}

/**
 * A signed, short-lived token that binds a set of storage paths to one
 * submission. The browser receives it after server-side validation and sends
 * it back with the enquiry, so the enquiry endpoint can trust the attachment
 * metadata without accepting arbitrary paths from the client.
 */
export function createSubmissionToken(files: SignedFile[]): string {
  const payload = Buffer.from(
    JSON.stringify({ v: 1, exp: Date.now() + TOKEN_TTL_MS, files }),
  ).toString("base64url");

  const signature = createHmac("sha256", signingSecret())
    .update(payload)
    .digest("base64url");

  return `${payload}.${signature}`;
}

export function verifySubmissionToken(token: string): SignedFile[] | null {
  const [payload, signature] = token.split(".");
  if (!payload || !signature) return null;

  const expected = createHmac("sha256", signingSecret())
    .update(payload)
    .digest();

  let provided: Buffer;
  try {
    provided = Buffer.from(signature, "base64url");
  } catch {
    return null;
  }

  if (provided.length !== expected.length) return null;
  if (!timingSafeEqual(provided, expected)) return null;

  let parsed: unknown;
  try {
    parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
  } catch {
    return null;
  }

  const claims = claimsSchema.safeParse(parsed);
  if (!claims.success) return null;
  if (claims.data.exp <= Date.now()) return null;

  // Re-check every entry even though the token is signed; this protects
  // against older tokens issued before a validation rule changed.
  const files: SignedFile[] = [];
  for (const file of claims.data.files) {
    if (!isSafeStoragePath(file.path)) return null;
    if (!isAllowedMimeType(file.type)) return null;
    if (validateFileMetadata(file)) return null;
    files.push({
      path: file.path,
      name: file.name,
      type: file.type,
      size: file.size,
    });
  }

  return files;
}
