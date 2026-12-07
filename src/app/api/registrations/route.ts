import { randomUUID } from "node:crypto";
import {
  getClientIp,
  isSameOrigin,
  jsonResponse,
  rateLimit,
} from "@/lib/api";
import {
  ConfigurationError,
  EmailDeliveryError,
  sendRegistrationEmail,
  type EmailAttachment,
} from "@/lib/email";
import { MAX_FILES, MAX_TOTAL_BYTES, MAX_TOTAL_MB } from "@/lib/form-config";
import {
  formatFileSize,
  resolveMimeType,
  sanitiseFileName,
  validateFileMetadata,
} from "@/lib/files";
import {
  fieldErrorsFromZod,
  registrationFieldsSchema,
} from "@/lib/validation";

export const runtime = "nodejs";
export const maxDuration = 30;

function reference(): string {
  return `REG-${randomUUID().replace(/-/g, "").slice(0, 8).toUpperCase()}`;
}

export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return jsonResponse({ error: "This request was blocked." }, 403);
  }

  const limit = rateLimit(
    `registrations:${getClientIp(request)}`,
    6,
    10 * 60 * 1000,
  );
  if (!limit.allowed) {
    return jsonResponse(
      {
        error:
          "Too many registrations have been submitted from this connection. Please wait a few minutes and try again.",
      },
      429,
      { "Retry-After": String(limit.retryAfterSeconds) },
    );
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return jsonResponse({ error: "Invalid request." }, 400);
  }

  const rawFields = form.get("fields");
  if (typeof rawFields !== "string") {
    return jsonResponse({ error: "Invalid request." }, 400);
  }

  let body: unknown;
  try {
    body = JSON.parse(rawFields);
  } catch {
    return jsonResponse({ error: "Invalid request." }, 400);
  }

  // Honeypot: hidden from real users, so any value means a bot.
  const honeypot = form.get("honeypot");
  if (typeof honeypot === "string" && honeypot.trim()) {
    return jsonResponse({ error: "We couldn't process this request." }, 400);
  }

  const parsed = registrationFieldsSchema.safeParse(body);
  if (!parsed.success) {
    return jsonResponse(
      {
        error: "Please check the highlighted fields and try again.",
        fieldErrors: fieldErrorsFromZod(parsed.error),
      },
      400,
    );
  }

  const files = form
    .getAll("files")
    .filter((entry): entry is File => entry instanceof File && entry.size > 0);

  if (files.length > MAX_FILES) {
    return jsonResponse(
      { error: `You can attach up to ${MAX_FILES} files.` },
      400,
    );
  }

  let totalBytes = 0;
  const attachments: EmailAttachment[] = [];

  for (const file of files) {
    const error = validateFileMetadata({
      name: file.name,
      type: file.type,
      size: file.size,
    });
    if (error) return jsonResponse({ error }, 400);

    const mime = resolveMimeType({ name: file.name, type: file.type, size: file.size });
    if (!mime) {
      return jsonResponse({ error: "Unsupported file type." }, 400);
    }

    totalBytes += file.size;
    if (totalBytes > MAX_TOTAL_BYTES) {
      return jsonResponse(
        {
          error: `Attachments cannot exceed ${MAX_TOTAL_MB} MB in total (${formatFileSize(
            totalBytes,
          )} selected).`,
        },
        400,
      );
    }

    attachments.push({
      filename: sanitiseFileName(file.name),
      contentType: mime,
      content: Buffer.from(await file.arrayBuffer()).toString("base64"),
    });
  }

  const submittedAt = new Date().toISOString();
  const receipt = reference();

  try {
    await sendRegistrationEmail({
      reference: receipt,
      submittedAt,
      fields: parsed.data,
      attachments,
    });
  } catch (error) {
    if (error instanceof ConfigurationError) {
      console.error("[registrations] configuration error:", error.message);
      return jsonResponse(
        {
          error:
            "Online registrations are temporarily unavailable. Please try again shortly.",
        },
        503,
      );
    }

    if (error instanceof EmailDeliveryError) {
      console.error("[registrations] email delivery failed:", error.message);
      return jsonResponse(
        {
          error:
            "We couldn't send your registration just now. Please try again in a moment, or email us the details directly.",
        },
        502,
      );
    }

    console.error("[registrations] unexpected error:", error);
    return jsonResponse(
      { error: "Something went wrong. Please try again in a moment." },
      500,
    );
  }

  return jsonResponse({ ok: true, reference: receipt, submittedAt });
}
