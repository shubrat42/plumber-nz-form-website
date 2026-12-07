"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { cn } from "@/lib/cn";
import {
  MAX_FILES,
  MAX_TOTAL_BYTES,
  MAX_TOTAL_MB,
  STORAGE_BUCKET,
} from "@/lib/form-config";
import {
  resolveMimeType,
  validateFileBatch,
  validateFileMetadata,
} from "@/lib/files";
import {
  EMPTY_FORM_VALUES,
  OTHER_SERVICE,
  WEBSITE_OPTIONS,
  fieldErrorsFromZod,
  registrationFieldsSchema,
  type HasWebsite,
  type RegistrationFormValues,
  type Service,
} from "@/lib/validation";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";
import { FileUploader, type AttachmentItem } from "./file-uploader";
import {
  SectionHeading,
  SegmentedField,
  ServiceSelector,
  TextAreaField,
  TextField,
} from "./form-controls";
import { SuccessPanel, type RegistrationReceipt } from "./success-panel";
import {
  AlertIcon,
  ArrowRightIcon,
  LoaderIcon,
  ShieldIcon,
  TrashIcon,
} from "./icons";

type Phase = "idle" | "uploading" | "saving";

type UploadSession = {
  uploads: { path: string; token: string }[];
  submissionToken: string;
};

class ApiRequestError extends Error {
  fieldErrors?: Record<string, string>;

  constructor(message: string, fieldErrors?: Record<string, string>) {
    super(message);
    this.name = "ApiRequestError";
    this.fieldErrors = fieldErrors;
  }
}

async function postJson<T>(url: string, payload: unknown): Promise<T> {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  const data = (await response.json().catch(() => null)) as
    | { error?: string; fieldErrors?: Record<string, string> }
    | null;

  if (!response.ok) {
    throw new ApiRequestError(
      data?.error ?? "Something went wrong. Please try again.",
      data?.fieldErrors,
    );
  }

  return data as T;
}

const WEBSITE_SEGMENTS = WEBSITE_OPTIONS.map((option) => ({
  value: option,
  label: option === "Yes" ? "Yes" : "No",
}));

function newId(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

const SECTION = "border-t border-line pt-6";
const GRID = "mt-4 grid gap-x-4 gap-y-3 sm:grid-cols-2";

export function RegistrationForm() {
  const [values, setValues] = useState<RegistrationFormValues>(() => ({
    ...EMPTY_FORM_VALUES,
    services: [],
  }));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [attachments, setAttachments] = useState<AttachmentItem[]>([]);
  const [fileError, setFileError] = useState("");
  const [serverError, setServerError] = useState("");
  const [phase, setPhase] = useState<Phase>("idle");
  const [uploadedCount, setUploadedCount] = useState(0);
  const [receipt, setReceipt] = useState<RegistrationReceipt | null>(null);
  const [clearOpen, setClearOpen] = useState(false);
  const [honeypot, setHoneypot] = useState("");

  const formRef = useRef<HTMLFormElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const previewUrls = useRef<Set<string>>(new Set());
  const submittingRef = useRef(false);

  const busy = phase !== "idle";
  const showsOther = values.services.includes(OTHER_SERVICE);
  const progress =
    phase === "saving"
      ? 94
      : phase === "uploading"
        ? attachments.length > 0
          ? Math.max(8, Math.round((uploadedCount / attachments.length) * 88))
          : 12
        : 0;

  useEffect(() => {
    const previews = previewUrls.current;
    return () => {
      previews.forEach((url) => URL.revokeObjectURL(url));
      previews.clear();
    };
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (clearOpen && !dialog.open) dialog.showModal();
    if (!clearOpen && dialog.open) dialog.close();
  }, [clearOpen]);

  function clearErrors(...keys: string[]) {
    setErrors((current) => {
      if (!keys.some((key) => current[key])) return current;
      const next = { ...current };
      for (const key of keys) delete next[key];
      return next;
    });
    setServerError("");
  }

  function updateField<K extends keyof RegistrationFormValues>(
    key: K,
    value: RegistrationFormValues[K],
  ) {
    setValues((current) => ({ ...current, [key]: value }));
    clearErrors(key);
  }

  function toggleService(service: Service) {
    setValues((current) => {
      const selected = current.services.includes(service);
      return {
        ...current,
        services: selected
          ? current.services.filter((item) => item !== service)
          : [...current.services, service],
        // Drop the free-text answer when "Other" is deselected.
        otherServices:
          selected && service === OTHER_SERVICE ? "" : current.otherServices,
      };
    });
    clearErrors("services", "otherServices");
  }

  function selectHasWebsite(value: HasWebsite) {
    setValues((current) => ({
      ...current,
      hasWebsite: value,
      websiteUrl: value === "No" ? "" : current.websiteUrl,
    }));
    clearErrors("hasWebsite", "websiteUrl");
  }

  function addFiles(files: File[]) {
    if (busy || files.length === 0) return;

    let count = attachments.length;
    let total = attachments.reduce((sum, item) => sum + item.file.size, 0);
    const accepted: AttachmentItem[] = [];
    const messages = new Set<string>();

    for (const file of files) {
      if (count >= MAX_FILES) {
        messages.add(`You can attach up to ${MAX_FILES} files.`);
        break;
      }

      const duplicate =
        attachments.some(
          (item) =>
            item.file.name === file.name &&
            item.file.size === file.size &&
            item.file.lastModified === file.lastModified,
        ) ||
        accepted.some(
          (item) =>
            item.file.name === file.name &&
            item.file.size === file.size &&
            item.file.lastModified === file.lastModified,
        );

      if (duplicate) {
        messages.add(`${file.name} is already attached.`);
        continue;
      }

      const validationError = validateFileMetadata(file);
      if (validationError) {
        messages.add(validationError);
        continue;
      }

      if (total + file.size > MAX_TOTAL_BYTES) {
        messages.add(
          `Attachments cannot exceed ${MAX_TOTAL_MB} MB in total. Remove a file and try again.`,
        );
        break;
      }

      const previewUrl = file.type.startsWith("image/")
        ? URL.createObjectURL(file)
        : undefined;
      if (previewUrl) previewUrls.current.add(previewUrl);

      accepted.push({
        id: newId(),
        file,
        previewUrl,
        status: "ready",
      });
      count += 1;
      total += file.size;
    }

    if (accepted.length > 0) {
      setAttachments((current) => [...current, ...accepted]);
      setServerError("");
    }

    setFileError(messages.size > 0 ? Array.from(messages).join(" ") : "");
  }

  function removeFile(id: string) {
    if (busy) return;
    setAttachments((current) => {
      const item = current.find((entry) => entry.id === id);
      if (item?.previewUrl) {
        URL.revokeObjectURL(item.previewUrl);
        previewUrls.current.delete(item.previewUrl);
      }
      return current.filter((entry) => entry.id !== id);
    });
    setFileError("");
  }

  function revokePreviewUrls() {
    previewUrls.current.forEach((url) => URL.revokeObjectURL(url));
    previewUrls.current.clear();
  }

  function resetForm() {
    revokePreviewUrls();
    setValues({ ...EMPTY_FORM_VALUES, services: [] });
    setErrors({});
    setAttachments([]);
    setFileError("");
    setServerError("");
    setPhase("idle");
    setUploadedCount(0);
    setHoneypot("");
    setClearOpen(false);
  }

  function focusFirstInvalid() {
    requestAnimationFrame(() => {
      formRef.current
        ?.querySelector<HTMLElement>(
          '[aria-invalid="true"], [data-invalid="true"]',
        )
        ?.focus();
    });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submittingRef.current || busy) return;

    setServerError("");
    setFileError("");

    const parsed = registrationFieldsSchema.safeParse(values);
    if (!parsed.success) {
      setErrors(fieldErrorsFromZod(parsed.error));
      focusFirstInvalid();
      return;
    }

    if (attachments.length > MAX_FILES) {
      setFileError(`You can attach up to ${MAX_FILES} files.`);
      return;
    }

    const batchError = validateFileBatch(attachments.map((item) => item.file));
    if (batchError) {
      setFileError(batchError);
      return;
    }

    submittingRef.current = true;
    setErrors({});
    setPhase("uploading");
    setUploadedCount(0);
    setAttachments((current) =>
      current.map((item) => ({ ...item, status: "ready" })),
    );

    try {
      const session = await postJson<UploadSession>("/api/uploads", {
        files: attachments.map((item) => ({
          name: item.file.name,
          type: resolveMimeType(item.file) ?? item.file.type,
          size: item.file.size,
        })),
        honeypot,
      });

      if (session.uploads.length !== attachments.length) {
        throw new Error(
          "Your upload session was interrupted. Please try again.",
        );
      }

      if (attachments.length > 0) {
        const supabase = getSupabaseBrowserClient();
        const bucket = supabase.storage.from(STORAGE_BUCKET);

        for (let index = 0; index < attachments.length; index += 1) {
          const item = attachments[index]!;
          const upload = session.uploads[index]!;
          const mime = resolveMimeType(item.file);

          setAttachments((current) =>
            current.map((entry) =>
              entry.id === item.id ? { ...entry, status: "uploading" } : entry,
            ),
          );

          const { error } = await bucket.uploadToSignedUrl(
            upload.path,
            upload.token,
            item.file,
            {
              contentType: mime ?? "application/octet-stream",
              upsert: false,
            },
          );

          if (error) {
            setAttachments((current) =>
              current.map((entry) =>
                entry.id === item.id ? { ...entry, status: "error" } : entry,
              ),
            );
            throw new Error(
              `We couldn't upload ${item.file.name}. Check your connection and try again.`,
            );
          }

          setAttachments((current) =>
            current.map((entry) =>
              entry.id === item.id ? { ...entry, status: "done" } : entry,
            ),
          );
          setUploadedCount(index + 1);
        }
      }

      setPhase("saving");

      // Send the raw values: the server re-validates and normalises them.
      const result = await postJson<{
        ok: true;
        reference: string;
        submittedAt: string;
      }>("/api/registrations", {
        submissionToken: session.submissionToken,
        fields: values,
        honeypot,
      });

      revokePreviewUrls();
      setAttachments([]);
      setReceipt({
        reference: result.reference,
        submittedAt: result.submittedAt,
      });
    } catch (error) {
      if (error instanceof ApiRequestError) {
        setServerError(error.message);
        if (error.fieldErrors) {
          setErrors(error.fieldErrors);
          focusFirstInvalid();
        }
      } else {
        setServerError(
          error instanceof Error
            ? error.message
            : "Something went wrong. Please try again.",
        );
      }
    } finally {
      submittingRef.current = false;
      setPhase("idle");
    }
  }

  if (receipt) {
    return (
      <SuccessPanel
        receipt={receipt}
        onReset={() => {
          setReceipt(null);
          resetForm();
          requestAnimationFrame(() => {
            window.scrollTo({ top: 0, behavior: "smooth" });
            formRef.current?.querySelector<HTMLInputElement>("input")?.focus();
          });
        }}
      />
    );
  }

  return (
    <>
      <div className="animate-rise overflow-hidden rounded-[24px] border border-white bg-white shadow-card ring-1 ring-navy/[0.04]">
        <div
          aria-hidden="true"
          className="h-[2px] w-full bg-gradient-to-r from-navy via-cyan-deep to-cyan-300"
        />

        <form ref={formRef} noValidate onSubmit={handleSubmit} className="relative">
          <div className="space-y-6 px-5 py-6 sm:px-8 sm:py-7">
            {/* -------------------------------------------------------------- */}
            {/* 01 · Plumber details                                           */}
            {/* -------------------------------------------------------------- */}
            <section>
              <SectionHeading number="01" title="Plumber details" />
              <div className={GRID}>
                <TextField
                  id="full-name"
                  label="Full name"
                  required
                  name="fullName"
                  autoComplete="name"
                  placeholder="e.g. Aroha Williams"
                  value={values.fullName}
                  onChange={(event) => updateField("fullName", event.target.value)}
                  error={errors.fullName}
                  maxLength={100}
                />

                <TextField
                  id="business-name"
                  label="Business / company name"
                  required
                  name="businessName"
                  autoComplete="organization"
                  placeholder="e.g. Williams Plumbing Ltd"
                  value={values.businessName}
                  onChange={(event) =>
                    updateField("businessName", event.target.value)
                  }
                  error={errors.businessName}
                  maxLength={120}
                />

                <TextField
                  id="email"
                  label="Email address"
                  required
                  name="email"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  placeholder="you@example.co.nz"
                  value={values.email}
                  onChange={(event) => updateField("email", event.target.value)}
                  error={errors.email}
                  maxLength={254}
                />

                <TextField
                  id="phone"
                  label="Contact number"
                  required
                  prefix="+64"
                  name="phone"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel-national"
                  placeholder="21 123 4567"
                  value={values.phone}
                  onChange={(event) => updateField("phone", event.target.value)}
                  error={errors.phone}
                  hint="NZ mobile or landline"
                  maxLength={30}
                />

                <TextField
                  id="business-address"
                  label="Business address"
                  required
                  containerClassName="sm:col-span-2"
                  name="businessAddress"
                  autoComplete="street-address"
                  placeholder="123 Queen Street, Auckland CBD"
                  value={values.businessAddress}
                  onChange={(event) =>
                    updateField("businessAddress", event.target.value)
                  }
                  error={errors.businessAddress}
                  maxLength={200}
                />

                <TextField
                  id="city-suburb"
                  label="City / suburb"
                  required
                  name="citySuburb"
                  autoComplete="address-level2"
                  placeholder="Grey Lynn, Auckland"
                  value={values.citySuburb}
                  onChange={(event) => updateField("citySuburb", event.target.value)}
                  error={errors.citySuburb}
                  maxLength={100}
                />
              </div>
            </section>

            {/* -------------------------------------------------------------- */}
            {/* 02 · Services offered                                          */}
            {/* -------------------------------------------------------------- */}
            <section className={SECTION}>
              <SectionHeading number="02" title="Services offered" />
              <div className="mt-4 space-y-3">
                <ServiceSelector
                  value={values.services}
                  onToggle={toggleService}
                  error={errors.services}
                />

                {showsOther ? (
                  <div className="animate-rise">
                    <TextField
                      id="other-services"
                      label="Which other services do you provide?"
                      required
                      name="otherServices"
                      placeholder="e.g. Solar hot water, pump servicing, septic systems"
                      value={values.otherServices}
                      onChange={(event) =>
                        updateField("otherServices", event.target.value)
                      }
                      error={errors.otherServices}
                      hint="You selected “Other”, so please describe the additional services you offer."
                      maxLength={500}
                    />
                  </div>
                ) : null}
              </div>
            </section>

            {/* -------------------------------------------------------------- */}
            {/* 03 · Business profile                                          */}
            {/* -------------------------------------------------------------- */}
            <section className={SECTION}>
              <SectionHeading number="03" title="Business profile" />
              <div className={GRID}>
                <TextAreaField
                  id="business-description"
                  label="Briefly describe your business"
                  required
                  containerClassName="sm:col-span-2"
                  name="businessDescription"
                  rows={4}
                  placeholder="Tell us what your business does, who you work for and what sets you apart."
                  value={values.businessDescription}
                  onChange={(event) =>
                    updateField("businessDescription", event.target.value)
                  }
                  error={errors.businessDescription}
                  maxLength={2000}
                />

                <TextField
                  id="years-experience"
                  label="Years of experience"
                  required
                  name="yearsExperience"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={70}
                  step={1}
                  placeholder="e.g. 12"
                  value={values.yearsExperience}
                  onChange={(event) =>
                    updateField("yearsExperience", event.target.value)
                  }
                  error={errors.yearsExperience}
                  hint="Whole years, 0–70."
                />

                <TextField
                  id="service-areas"
                  label="Areas / regions you serve"
                  required
                  name="serviceAreas"
                  placeholder="e.g. Auckland-wide, North Shore, Hamilton"
                  value={values.serviceAreas}
                  onChange={(event) =>
                    updateField("serviceAreas", event.target.value)
                  }
                  error={errors.serviceAreas}
                  hint="List the towns, cities or regions you cover."
                  maxLength={300}
                />
              </div>
            </section>

            {/* -------------------------------------------------------------- */}
            {/* 04 · Website requirements                                      */}
            {/* -------------------------------------------------------------- */}
            <section className={SECTION}>
              <SectionHeading number="04" title="Website requirements" />
              <div className="mt-4 space-y-3">
                <SegmentedField<HasWebsite>
                  legend="Do you currently have a website?"
                  name="hasWebsite"
                  value={values.hasWebsite}
                  options={WEBSITE_SEGMENTS}
                  onChange={selectHasWebsite}
                  error={errors.hasWebsite}
                  columnsClassName="grid-cols-2 sm:max-w-[17rem]"
                />

                {values.hasWebsite === "Yes" ? (
                  <div className="animate-rise">
                    <TextField
                      id="existing-website"
                      label="Existing website URL"
                      required
                      name="websiteUrl"
                      type="url"
                      inputMode="url"
                      autoComplete="url"
                      placeholder="https://www.example.co.nz"
                      value={values.websiteUrl}
                      onChange={(event) =>
                        updateField("websiteUrl", event.target.value)
                      }
                      error={errors.websiteUrl}
                      maxLength={255}
                    />
                  </div>
                ) : null}

                <TextField
                  id="preferred-domain"
                  label="Preferred website domain name"
                  required
                  name="preferredDomain"
                  inputMode="url"
                  autoComplete="off"
                  placeholder="xyzplumber.nz"
                  value={values.preferredDomain}
                  onChange={(event) =>
                    updateField("preferredDomain", event.target.value)
                  }
                  error={errors.preferredDomain}
                  hint="Enter your preferred website domain name. Final availability and registration will need to be checked."
                  maxLength={120}
                />
              </div>
            </section>

            {/* -------------------------------------------------------------- */}
            {/* 05 · Additional information                                    */}
            {/* -------------------------------------------------------------- */}
            <section className={SECTION}>
              <SectionHeading number="05" title="Additional information" badge="Optional" />
              <div className="mt-4">
                <TextAreaField
                  id="additional-info"
                  label="Is there anything else you would like us to know?"
                  optional
                  name="additionalInfo"
                  rows={3}
                  placeholder="Anything else that helps us understand your business."
                  value={values.additionalInfo}
                  onChange={(event) =>
                    updateField("additionalInfo", event.target.value)
                  }
                  error={errors.additionalInfo}
                  maxLength={2000}
                />
              </div>
            </section>

            {/* -------------------------------------------------------------- */}
            {/* 06 · Documents + submit                                        */}
            {/* -------------------------------------------------------------- */}
            <section className={SECTION}>
              <SectionHeading
                number="06"
                title="Supporting documents"
                badge="Optional"
              />

              <div className="mt-4">
                <FileUploader
                  items={attachments}
                  error={fileError}
                  disabled={busy}
                  onAdd={addFiles}
                  onRemove={removeFile}
                  label="Upload Business Documents, Photos or Other Files"
                />
              </div>
            </section>

            <div className={SECTION}>
              <p className="mb-3 flex items-start gap-1.5 text-[9.5px] leading-4 text-muted/70">
                <ShieldIcon
                  size={12}
                  className="mt-px shrink-0 text-cyan-deep"
                />
                Your details are encrypted in transit and are only used to review
                your business registration.
              </p>

              {serverError ? (
                <div
                  role="alert"
                  className="mb-3 flex items-start gap-2 rounded-lg border border-danger/15 bg-danger/[0.055] px-2.5 py-2 text-[10px] font-semibold leading-4 text-danger"
                >
                  <AlertIcon size={13} className="mt-px shrink-0" />
                  <span>{serverError}</span>
                </div>
              ) : null}

              {busy ? (
                <div className="mb-3">
                  <div className="mb-1.5 flex items-center justify-between gap-2 text-[9.5px] font-semibold text-muted">
                    <span aria-live="polite">
                      {phase === "saving"
                        ? "Saving your registration securely…"
                        : attachments.length === 0
                          ? "Preparing your registration…"
                          : `Uploading file ${Math.min(
                              uploadedCount + 1,
                              attachments.length,
                            )} of ${attachments.length}…`}
                    </span>
                    <span className="tabular-nums text-cyan-deep">
                      {progress}%
                    </span>
                  </div>
                  <div
                    className="h-1.5 overflow-hidden rounded-full bg-line"
                    role="progressbar"
                    aria-label="Registration submission progress"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={progress}
                  >
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-cyan to-cyan-deep transition-[width] duration-300"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                </div>
              ) : null}

              <button
                type="submit"
                disabled={busy}
                aria-busy={busy}
                className={cn(
                  "group relative inline-flex h-11 w-full items-center justify-center gap-2 overflow-hidden rounded-xl bg-navy px-5 text-[12px] font-bold tracking-[0.005em] text-white shadow-[0_12px_26px_-14px_rgba(10,34,57,0.85)] transition duration-200 hover:bg-navy-soft hover:shadow-[0_14px_30px_-14px_rgba(10,34,57,0.9)] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-cyan/30 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-75",
                )}
              >
                {busy ? (
                  <>
                    <LoaderIcon size={15} />
                    {phase === "saving" ? "Submitting…" : "Uploading…"}
                  </>
                ) : (
                  <>
                    Submit Registration
                    <ArrowRightIcon
                      size={15}
                      className="transition-transform duration-200 group-hover:translate-x-0.5"
                    />
                  </>
                )}
              </button>

              <div className="mt-2 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setClearOpen(true)}
                  disabled={busy}
                  className="inline-flex items-center gap-1 text-[9.5px] font-semibold text-muted/70 transition hover:text-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan/30 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <TrashIcon size={11} />
                  Clear form
                </button>
                <span className="text-[8.5px] font-medium tracking-wide text-muted/50">
                  NZST / NZDT
                </span>
              </div>
            </div>
          </div>

          {/* Honeypot: hidden from real users and assistive technology. */}
          <div
            aria-hidden="true"
            className="absolute -left-[9999px] top-0 h-px w-px overflow-hidden"
          >
            <label htmlFor="companyWebsite">Company website</label>
            <input
              id="companyWebsite"
              name="companyWebsite"
              type="text"
              tabIndex={-1}
              autoComplete="off"
              value={honeypot}
              onChange={(event) => setHoneypot(event.target.value)}
            />
          </div>
        </form>
      </div>

      <dialog
        ref={dialogRef}
        aria-labelledby="clear-form-title"
        onCancel={() => setClearOpen(false)}
        onClose={() => setClearOpen(false)}
        onMouseDown={(event) => {
          if (event.target === event.currentTarget) setClearOpen(false);
        }}
        className="m-auto max-w-[calc(100vw-2rem)] rounded-2xl bg-transparent p-0 backdrop:bg-navy/45 backdrop:backdrop-blur-[3px]"
      >
        <div className="w-[min(92vw,385px)] rounded-2xl border border-white bg-white p-5 shadow-2xl">
          <span className="mb-3 grid size-9 place-items-center rounded-full bg-danger/[0.08] text-danger">
            <TrashIcon size={16} />
          </span>
          <h2
            id="clear-form-title"
            className="text-[16px] font-extrabold tracking-[-0.02em] text-navy"
          >
            Clear this form?
          </h2>
          <p className="mt-1.5 text-[11.5px] leading-5 text-muted">
            All entered details and attached files will be removed. This
            can&apos;t be undone.
          </p>
          <div className="mt-5 flex gap-2">
            <button
              type="button"
              autoFocus
              onClick={() => setClearOpen(false)}
              className="h-9 flex-1 rounded-lg border border-line bg-white text-[11px] font-bold text-ink transition hover:bg-mist focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan/30"
            >
              Keep details
            </button>
            <button
              type="button"
              onClick={() => {
                resetForm();
                setClearOpen(false);
              }}
              className="h-9 flex-1 rounded-lg bg-danger text-[11px] font-bold text-white transition hover:bg-danger/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger/30 focus-visible:ring-offset-2"
            >
              Yes, clear form
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}
