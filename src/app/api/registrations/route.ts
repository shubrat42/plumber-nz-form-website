import {
  getClientIp,
  isSameOrigin,
  jsonResponse,
  rateLimit,
} from "@/lib/api";
import { STORAGE_BUCKET } from "@/lib/form-config";
import { ConfigurationError, getSupabaseAdmin } from "@/lib/supabase/admin";
import { verifySubmissionToken } from "@/lib/upload-token";
import {
  fieldErrorsFromZod,
  registrationRequestSchema,
} from "@/lib/validation";

export const runtime = "nodejs";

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

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: "Invalid request." }, 400);
  }

  const parsed = registrationRequestSchema.safeParse(body);
  if (!parsed.success) {
    return jsonResponse(
      {
        error: "Please check the highlighted fields and try again.",
        fieldErrors: fieldErrorsFromZod(parsed.error),
      },
      400,
    );
  }

  if (parsed.data.honeypot.trim()) {
    return jsonResponse({ error: "We couldn't process this request." }, 400);
  }

  let files;
  try {
    files = verifySubmissionToken(parsed.data.submissionToken);
  } catch (error) {
    console.error("[registrations] token verification failed:", error);
    return jsonResponse(
      { error: "Online registrations are temporarily unavailable." },
      503,
    );
  }

  if (!files) {
    return jsonResponse(
      { error: "Your upload session has expired. Please attach your files again." },
      400,
    );
  }

  const fields = parsed.data.fields;

  try {
    const supabase = getSupabaseAdmin();
    const bucket = supabase.storage.from(STORAGE_BUCKET);

    // The token proves these paths were issued by us, but test that the files
    // actually landed in Storage before creating a database record.
    const checks = await Promise.all(
      files.map(async (file) => {
        const { data } = await bucket.exists(file.path);
        return data === true;
      }),
    );

    if (checks.some((exists) => !exists)) {
      return jsonResponse(
        {
          error:
            "One or more attachments didn't finish uploading. Please remove them and try again.",
        },
        400,
      );
    }

    const { data, error } = await supabase
      .from("plumber_registrations")
      .insert({
        full_name: fields.fullName,
        business_name: fields.businessName,
        email: fields.email,
        phone: fields.phone,
        business_address: fields.businessAddress,
        city_suburb: fields.citySuburb,
        services: fields.services,
        other_services: fields.otherServices,
        business_description: fields.businessDescription,
        years_experience: fields.yearsExperience,
        service_areas: fields.serviceAreas,
        has_website: fields.hasWebsite === "Yes",
        website_url: fields.websiteUrl,
        preferred_domain: fields.preferredDomain,
        additional_info: fields.additionalInfo || null,
        attachments: files,
        status: "new",
      })
      .select("reference, submitted_at")
      .single();

    if (error) {
      console.error("[registrations] insert failed:", error);

      // Do not leave uploaded documents orphaned if the record could not be saved.
      await bucket.remove(files.map((file) => file.path)).catch((cleanupError) => {
        console.error("[registrations] attachment cleanup failed:", cleanupError);
      });

      return jsonResponse(
        {
          error:
            "We couldn't save your registration just now. Please try again in a moment.",
        },
        500,
      );
    }

    return jsonResponse({
      ok: true,
      reference: data.reference,
      submittedAt: data.submitted_at,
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

    console.error("[registrations] unexpected error:", error);
    return jsonResponse(
      { error: "Something went wrong. Please try again in a moment." },
      500,
    );
  }
}
