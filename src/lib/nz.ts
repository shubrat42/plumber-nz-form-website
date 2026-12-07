import { parsePhoneNumberFromString } from "libphonenumber-js/min";
import { NZ_TIME_ZONE } from "./form-config";

/** Date parts for a given instant, in New Zealand local time. */
export function getNzDateParts(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-NZ", {
    timeZone: NZ_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  const value = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? "";

  return {
    year: value("year"),
    month: value("month"),
    day: value("day"),
  };
}

/** Today's date in NZ as YYYY-MM-DD (safe for <input type="date">). */
export function getNzDateString(date = new Date()): string {
  const { year, month, day } = getNzDateParts(date);
  return `${year}-${month}-${day}`;
}

/** Formats an ISO date (YYYY-MM-DD) as DD/MM/YYYY. */
export function formatNzDate(isoDate: string): string {
  const [year, month, day] = isoDate.split("-");
  if (!year || !month || !day) return isoDate;
  return `${day}/${month}/${year}`;
}

/** Example: 7 December 2026 at 2:15 pm NZDT */
export function formatNzDateTime(value: string | Date): string {
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "";

  return new Intl.DateTimeFormat("en-NZ", {
    timeZone: NZ_TIME_ZONE,
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: "short",
  }).format(date);
}

/**
 * Accepts common NZ formats (021 123 4567, 03 123 4567, +64 21 123 4567,
 * 64 21 123 4567) and returns E.164, or null when invalid.
 */
export function normaliseNzPhone(input: string): string | null {
  if (!input) return null;

  const digits = input.replace(/\D/g, "");
  if (!digits) return null;

  let national = digits;
  if (national.startsWith("64")) national = national.slice(2);
  else if (national.startsWith("0")) national = national.slice(1);

  // NZ numbers have 8–10 digits after the country/trunk prefix.
  if (national.length < 8 || national.length > 10) return null;

  const parsed = parsePhoneNumberFromString(`+64${national}`, "NZ");
  if (!parsed || !parsed.isValid()) return null;

  return parsed.number;
}

/** Human-friendly NZ number for the success screen / database display. */
export function formatNzPhone(e164: string): string {
  const parsed = parsePhoneNumberFromString(e164);
  return parsed?.formatNational() ?? e164;
}
