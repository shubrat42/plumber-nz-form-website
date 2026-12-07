import { z } from "zod";
import { getNzDateString, normaliseNzPhone } from "./nz";

export const SERVICES = [
  "General Plumbing",
  "Water Leak",
  "Blocked Drain",
  "Hot Water System",
  "Tap / Faucet Repair",
  "Toilet Repair",
  "Pipe Installation",
  "Bathroom Plumbing",
  "Kitchen Plumbing",
  "Emergency Plumbing",
  "New Installation",
  "Other",
] as const;

export const PROPERTY_TYPES = [
  "Residential",
  "Commercial",
  "Industrial",
  "Other",
] as const;

export const URGENCY_LEVELS = [
  "Emergency",
  "Urgent",
  "Within a Few Days",
  "Flexible / No Rush",
] as const;

export const CONTACT_METHODS = ["Phone", "Email"] as const;

export type Service = (typeof SERVICES)[number];
export type PropertyType = (typeof PROPERTY_TYPES)[number];
export type Urgency = (typeof URGENCY_LEVELS)[number];
export type ContactMethod = (typeof CONTACT_METHODS)[number];

export type EnquiryFormValues = {
  fullName: string;
  email: string;
  phone: string;
  propertyAddress: string;
  suburbCity: string;
  preferredContactMethod: ContactMethod;
  services: Service[];
  propertyType: PropertyType | "";
  description: string;
  urgency: Urgency | "";
  preferredDate: string;
};

export const EMPTY_FORM_VALUES: EnquiryFormValues = {
  fullName: "",
  email: "",
  phone: "",
  propertyAddress: "",
  suburbCity: "",
  preferredContactMethod: "Phone",
  services: [],
  propertyType: "",
  description: "",
  urgency: "",
  preferredDate: "",
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function isRealIsoDate(value: string): boolean {
  if (!ISO_DATE_PATTERN.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

export const enquiryFieldsSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Please enter your full name.")
    .max(100, "Please keep your name under 100 characters."),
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
    .min(1, "Please enter your phone number.")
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
  propertyAddress: z
    .string()
    .trim()
    .min(5, "Please enter the property address.")
    .max(200, "Please keep the address under 200 characters."),
  suburbCity: z
    .string()
    .trim()
    .max(100, "Please keep the suburb or city under 100 characters."),
  preferredContactMethod: z.enum(CONTACT_METHODS, {
    error: "Choose how we should contact you.",
  }),
  services: z
    .array(z.enum(SERVICES))
    .min(1, "Select at least one plumbing service.")
    .max(SERVICES.length)
    .refine((items) => new Set(items).size === items.length, {
      message: "Please remove duplicate services.",
    }),
  propertyType: z.enum(PROPERTY_TYPES, {
    error: "Select a property type.",
  }),
  description: z
    .string()
    .trim()
    .min(10, "Please add a little more detail (at least 10 characters).")
    .max(2000, "Please keep the description under 2,000 characters."),
  urgency: z.enum(URGENCY_LEVELS, {
    error: "Select how urgent the work is.",
  }),
  preferredDate: z
    .string()
    .trim()
    .optional()
    .transform((value) => (value ? value : null))
    .refine((value) => value === null || isRealIsoDate(value), {
      message: "Choose a valid service date.",
    })
    .refine((value) => value === null || value >= getNzDateString(), {
      message: "Choose today or a future date.",
    }),
});

export type EnquiryFields = z.infer<typeof enquiryFieldsSchema>;

export const fileMetadataSchema = z.object({
  name: z.string().min(1).max(255),
  type: z.string().min(1).max(100),
  size: z.number().int().positive(),
});

export const uploadRequestSchema = z.object({
  files: z.array(fileMetadataSchema).min(1).max(30),
});

export const enquiryRequestSchema = z.object({
  submissionToken: z.string().min(20).max(20_000),
  fields: enquiryFieldsSchema,
  honeypot: z.string().max(500).optional().default(""),
});

/** Maps Zod issues onto form field names for inline display. */
export function fieldErrorsFromZod(
  error: z.ZodError,
): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "");
    if (key && !errors[key]) errors[key] = issue.message;
  }
  return errors;
}
