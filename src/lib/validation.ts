import { z } from "zod";
import { normaliseNzPhone } from "./nz";

/**
 * Services a plumbing business can advertise. Keep this list in sync with the
 * `services` CHECK constraint in supabase/migrations/0001_init.sql.
 */
export const SERVICES = [
  "General Plumbing",
  "Residential Plumbing",
  "Commercial Plumbing",
  "Emergency Plumbing",
  "Drain Unblocking",
  "Water Leak Repairs",
  "Hot Water Systems",
  "Gas Fitting",
  "Bathroom Plumbing",
  "Kitchen Plumbing",
  "Pipe Installation",
  "Maintenance & Repairs",
  "Roofing & Guttering",
  "Other",
] as const;

export const OTHER_SERVICE = "Other" as const;

export const WEBSITE_OPTIONS = ["Yes", "No"] as const;

export type Service = (typeof SERVICES)[number];
export type HasWebsite = (typeof WEBSITE_OPTIONS)[number];

export type RegistrationFormValues = {
  fullName: string;
  businessName: string;
  email: string;
  phone: string;
  businessAddress: string;
  citySuburb: string;
  services: Service[];
  otherServices: string;
  businessDescription: string;
  yearsExperience: string;
  serviceAreas: string;
  hasWebsite: HasWebsite | "";
  websiteUrl: string;
  preferredDomain: string;
  additionalInfo: string;
};

export const EMPTY_FORM_VALUES: RegistrationFormValues = {
  fullName: "",
  businessName: "",
  email: "",
  phone: "",
  businessAddress: "",
  citySuburb: "",
  services: [],
  otherServices: "",
  businessDescription: "",
  yearsExperience: "",
  serviceAreas: "",
  hasWebsite: "",
  websiteUrl: "",
  preferredDomain: "",
  additionalInfo: "",
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const DOMAIN_PATTERN =
  /^(?=.{4,120}$)([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/;

/** Accepts `example.co.nz` or `https://example.co.nz` and returns an absolute URL. */
export function toAbsoluteUrl(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return null;

  const candidate = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;

  try {
    const url = new URL(candidate);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    if (!url.hostname.includes(".")) return null;
    return url.toString();
  } catch {
    return null;
  }
}

/** Strips protocol, `www.` and any path so the stored value is just a domain. */
export function normaliseDomain(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/^www\./, "")
    .replace(/[/?#].*$/, "")
    .replace(/\.+$/, "");
}

const optionalText = (max: number, message: string) =>
  z.string().trim().max(max, message).optional().default("");

export const registrationFieldsSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, "Please enter your full name.")
      .max(100, "Please keep your name under 100 characters."),
    businessName: z
      .string()
      .trim()
      .min(2, "Please enter your business or company name.")
      .max(120, "Please keep the business name under 120 characters."),
    email: z
      .string()
      .trim()
      .min(1, "Please enter your email address.")
      .max(254, "Please use a shorter email address.")
      .regex(EMAIL_PATTERN, "Enter a valid email address.")
      .transform((value) => value.toLowerCase()),
    phone: z
      .string()
      .trim()
      .min(1, "Please enter your contact number.")
      .max(30, "Please use a shorter phone number.")
      .superRefine((value, ctx) => {
        if (!normaliseNzPhone(value)) {
          ctx.addIssue({
            code: "custom",
            message: "Enter a valid NZ phone number, e.g. 21 123 4567.",
          });
        }
      })
      .transform((value) => normaliseNzPhone(value) as string),
    businessAddress: z
      .string()
      .trim()
      .min(5, "Please enter your business address.")
      .max(200, "Please keep the address under 200 characters."),
    citySuburb: z
      .string()
      .trim()
      .min(2, "Please enter your city or suburb.")
      .max(100, "Please keep the city or suburb under 100 characters."),
    services: z
      .array(z.enum(SERVICES))
      .min(1, "Select at least one service your business provides.")
      .max(SERVICES.length)
      .refine((items) => new Set(items).size === items.length, {
        message: "Please remove duplicate services.",
      }),
    otherServices: optionalText(
      500,
      "Please keep the additional services under 500 characters.",
    ),
    businessDescription: z
      .string()
      .trim()
      .min(20, "Please describe your business in at least 20 characters.")
      .max(2000, "Please keep the description under 2,000 characters."),
    yearsExperience: z
      .string()
      .trim()
      .min(1, "Please enter your years of experience.")
      .refine((value) => /^\d{1,2}$/.test(value) && Number(value) <= 70, {
        message: "Enter a whole number of years between 0 and 70.",
      })
      .transform(Number),
    serviceAreas: z
      .string()
      .trim()
      .min(2, "List at least one area or region you serve.")
      .max(300, "Please keep the areas under 300 characters."),
    hasWebsite: z.enum(WEBSITE_OPTIONS, {
      error: "Tell us whether you currently have a website.",
    }),
    websiteUrl: optionalText(255, "Please keep the website address under 255 characters."),
    preferredDomain: z
      .string()
      .trim()
      .min(1, "Enter your preferred domain name.")
      .max(120, "Please keep the domain name under 120 characters.")
      .refine((value) => DOMAIN_PATTERN.test(normaliseDomain(value)), {
        message: "Enter a domain like xyzplumber.nz.",
      }),
    additionalInfo: optionalText(
      2000,
      "Please keep this under 2,000 characters.",
    ),
  })
  .superRefine((values, ctx) => {
    if (
      values.services.includes(OTHER_SERVICE) &&
      values.otherServices.trim().length < 3
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["otherServices"],
        message: "Tell us which other services you provide.",
      });
    }

    if (values.hasWebsite === "Yes" && !toAbsoluteUrl(values.websiteUrl)) {
      ctx.addIssue({
        code: "custom",
        path: ["websiteUrl"],
        message: "Enter a valid website address, e.g. example.co.nz.",
      });
    }
  })
  .transform((values) => ({
    ...values,
    otherServices: values.services.includes(OTHER_SERVICE)
      ? values.otherServices
      : null,
    websiteUrl:
      values.hasWebsite === "Yes" ? toAbsoluteUrl(values.websiteUrl) : null,
    preferredDomain: normaliseDomain(values.preferredDomain),
  }));

export type RegistrationFields = z.output<typeof registrationFieldsSchema>;

export const registrationRequestSchema = z.object({
  submissionToken: z.string().min(20).max(20_000),
  fields: registrationFieldsSchema,
  honeypot: z.string().max(500).optional().default(""),
});

/**
 * Maps Zod issues onto form field names for inline display. Request schemas
 * nest the form under `fields`, so that wrapper is skipped.
 */
export function fieldErrorsFromZod(
  error: z.ZodError,
): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const issue of error.issues) {
    const path = issue.path.filter(
      (segment): segment is string => typeof segment === "string",
    );
    const key = (path[0] === "fields" ? path[1] : path[0]) ?? "";
    if (key && !errors[key]) errors[key] = issue.message;
  }
  return errors;
}
