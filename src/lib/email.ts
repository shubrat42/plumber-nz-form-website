import "server-only";
import { formatNzDateTime } from "./nz";
import type { RegistrationFields } from "./validation";

/**
 * Registrations are delivered by email. Resend's HTTP API is called directly
 * with fetch, so the app needs no SDK and no database.
 */

const RESEND_ENDPOINT = "https://api.resend.com/emails";

/** Used when REGISTRATION_NOTIFICATION_EMAIL is not configured. */
export const DEFAULT_NOTIFICATION_EMAIL = "shubratphatkure25@gmail.com";

/**
 * `onboarding@resend.dev` works without a verified domain, but Resend only
 * delivers those messages to the email address that owns the Resend account.
 * Verify a domain and set MAIL_FROM once the real address is known.
 */
const DEFAULT_FROM = "NZ Plumber Registrations <onboarding@resend.dev>";

export class ConfigurationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ConfigurationError";
  }
}

export class EmailDeliveryError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "EmailDeliveryError";
  }
}

export type EmailAttachment = {
  filename: string;
  contentType: string;
  /** Base64 encoded file contents. */
  content: string;
};

type RegistrationEmailInput = {
  reference: string;
  submittedAt: string;
  fields: RegistrationFields;
  attachments: EmailAttachment[];
};

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function rows(fields: RegistrationFields): { label: string; value: string }[] {
  return [
    { label: "Full name", value: fields.fullName },
    { label: "Business / company name", value: fields.businessName },
    { label: "Email address", value: fields.email },
    { label: "Contact number", value: fields.phone },
    { label: "Business address", value: fields.businessAddress },
    { label: "City / suburb", value: fields.citySuburb },
    { label: "Services offered", value: fields.services.join(", ") },
    ...(fields.otherServices
      ? [{ label: "Other services", value: fields.otherServices }]
      : []),
    { label: "Business description", value: fields.businessDescription },
    { label: "Years of experience", value: String(fields.yearsExperience) },
    { label: "Areas / regions served", value: fields.serviceAreas },
    { label: "Currently has a website", value: fields.hasWebsite },
    ...(fields.websiteUrl
      ? [{ label: "Existing website", value: fields.websiteUrl }]
      : []),
    { label: "Preferred domain", value: fields.preferredDomain },
    ...(fields.additionalInfo
      ? [{ label: "Additional information", value: fields.additionalInfo }]
      : []),
  ];
}

export async function sendRegistrationEmail({
  reference,
  submittedAt,
  fields,
  attachments,
}: RegistrationEmailInput): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) {
    throw new ConfigurationError("RESEND_API_KEY is not set.");
  }

  const to =
    process.env.REGISTRATION_NOTIFICATION_EMAIL?.trim() ||
    DEFAULT_NOTIFICATION_EMAIL;
  const from = process.env.MAIL_FROM?.trim() || DEFAULT_FROM;
  const submittedAtNz = formatNzDateTime(submittedAt);

  const tableRows = rows(fields)
    .filter((row) => row.value.trim() !== "")
    .map(
      (row) => `
      <tr>
        <td style="padding:8px 12px;border-bottom:1px solid #e6edf3;font:600 12px/18px -apple-system,Segoe UI,Roboto,sans-serif;color:#5b7488;width:38%;vertical-align:top;">${escapeHtml(
          row.label,
        )}</td>
        <td style="padding:8px 12px;border-bottom:1px solid #e6edf3;font:400 13px/20px -apple-system,Segoe UI,Roboto,sans-serif;color:#0a2239;white-space:pre-wrap;">${escapeHtml(
          row.value,
        )}</td>
      </tr>`,
    )
    .join("");

  const attachmentNote =
    attachments.length > 0
      ? `<p style="margin:16px 0 0;font:400 12px/18px -apple-system,Segoe UI,Roboto,sans-serif;color:#5b7488;">${
          attachments.length
        } file${attachments.length === 1 ? "" : "s"} attached: ${escapeHtml(
          attachments.map((file) => file.filename).join(", "),
        )}</p>`
      : `<p style="margin:16px 0 0;font:400 12px/18px -apple-system,Segoe UI,Roboto,sans-serif;color:#5b7488;">No files were attached.</p>`;

  const html = `<!doctype html>
<html>
  <body style="margin:0;padding:24px;background:#f3f7fa;">
    <div style="max-width:640px;margin:0 auto;background:#ffffff;border:1px solid #e6edf3;border-radius:12px;overflow:hidden;">
      <div style="padding:20px 24px;background:#0a2239;">
        <p style="margin:0;font:700 10px/14px -apple-system,Segoe UI,Roboto,sans-serif;letter-spacing:0.18em;text-transform:uppercase;color:#8fdcf0;">New plumber registration</p>
        <h1 style="margin:6px 0 0;font:700 20px/26px -apple-system,Segoe UI,Roboto,sans-serif;color:#ffffff;">${escapeHtml(
          fields.businessName,
        )}</h1>
        <p style="margin:6px 0 0;font:400 12px/18px -apple-system,Segoe UI,Roboto,sans-serif;color:#b9cbd8;">${escapeHtml(
          reference,
        )} · submitted ${escapeHtml(submittedAtNz)} (NZ time)</p>
      </div>
      <table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;border-collapse:collapse;">
        ${tableRows}
      </table>
      <div style="padding:0 24px 20px;">
        ${attachmentNote}
        <p style="margin:12px 0 0;font:400 11px/17px -apple-system,Segoe UI,Roboto,sans-serif;color:#8a9dad;">Reply directly to this email to answer ${escapeHtml(
          fields.fullName,
        )}.</p>
      </div>
    </div>
  </body>
</html>`;

  const text = [
    `New plumber registration — ${fields.businessName}`,
    `Reference: ${reference}`,
    `Submitted: ${submittedAtNz} (NZ time)`,
    "",
    ...rows(fields)
      .filter((row) => row.value.trim() !== "")
      .map((row) => `${row.label}: ${row.value}`),
    "",
    attachments.length > 0
      ? `Attachments (${attachments.length}): ${attachments
          .map((file) => file.filename)
          .join(", ")}`
      : "No files were attached.",
  ].join("\n");

  let response: Response;
  try {
    response = await fetch(RESEND_ENDPOINT, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [to],
        reply_to: fields.email,
        subject: `New plumber registration — ${fields.businessName} (${reference})`,
        html,
        text,
        attachments,
      }),
      signal: AbortSignal.timeout(25_000),
    });
  } catch (error) {
    throw new EmailDeliveryError(
      error instanceof Error ? error.message : "Could not reach the email service.",
    );
  }

  if (!response.ok) {
    const body = await response.text().catch(() => "");
    throw new EmailDeliveryError(
      `Resend responded ${response.status}: ${body.slice(0, 500)}`,
    );
  }
}
