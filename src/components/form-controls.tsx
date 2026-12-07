"use client";

import {
  useId,
  type InputHTMLAttributes,
  type ReactNode,
  type TextareaHTMLAttributes,
} from "react";
import { cn } from "@/lib/cn";
import {
  SERVICES,
  URGENCY_LEVELS,
  type PropertyType,
  type Service,
  type Urgency,
} from "@/lib/validation";
import { CheckIcon } from "./icons";

/* -------------------------------------------------------------------------- */
/*  Layout                                                                    */
/* -------------------------------------------------------------------------- */

export function SectionHeading({
  number,
  title,
  badge,
}: {
  number: string;
  title: string;
  badge?: string;
}) {
  return (
    <div className="flex items-center gap-2.5">
      <span className="grid size-[23px] shrink-0 place-items-center rounded-full bg-navy text-[9px] font-extrabold tracking-[0.04em] text-white shadow-[0_1px_2px_rgba(10,34,57,0.2)]">
        {number}
      </span>
      <h2 className="text-[12.5px] font-extrabold tracking-[-0.01em] text-navy">
        {title}
      </h2>
      {badge ? (
        <span className="ml-auto rounded-full border border-line bg-mist/70 px-2 py-0.5 text-[8.5px] font-bold uppercase tracking-[0.12em] text-muted">
          {badge}
        </span>
      ) : null}
    </div>
  );
}

function LabelRow({
  htmlFor,
  label,
  optional,
  labelHint,
  required,
}: {
  htmlFor: string;
  label: string;
  optional?: boolean;
  labelHint?: string;
  required?: boolean;
}) {
  return (
    <div className="flex items-baseline justify-between gap-2">
      <label
        htmlFor={htmlFor}
        className="text-[11px] font-semibold leading-4 text-ink/80"
      >
        {label}
        {required ? (
          <span aria-hidden="true" className="ml-0.5 text-cyan">
            *
          </span>
        ) : null}
        {optional ? (
          <span className="ml-1.5 text-[8.5px] font-bold uppercase tracking-[0.12em] text-muted/60">
            Optional
          </span>
        ) : null}
      </label>
      {labelHint ? (
        <span className="text-[9px] font-medium tracking-wide text-muted/65">
          {labelHint}
        </span>
      ) : null}
    </div>
  );
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} role="alert" className="text-[10.5px] font-semibold leading-4 text-danger">
      {message}
    </p>
  );
}

/* -------------------------------------------------------------------------- */
/*  Text fields                                                               */
/* -------------------------------------------------------------------------- */

type BaseFieldProps = {
  label: string;
  error?: string;
  hint?: string;
  optional?: boolean;
  labelHint?: string;
  containerClassName?: string;
};

type TextFieldProps = BaseFieldProps &
  Omit<InputHTMLAttributes<HTMLInputElement>, "className" | "id"> & {
    id?: string;
    prefix?: string;
  };

export function TextField({
  label,
  error,
  hint,
  optional,
  labelHint,
  containerClassName,
  id: providedId,
  prefix,
  required,
  ...inputProps
}: TextFieldProps) {
  const generatedId = useId();
  const id = providedId ?? generatedId;
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const describedBy = [hint ? hintId : null, error ? errorId : null]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={cn("space-y-1.5", containerClassName)}>
      <LabelRow
        htmlFor={id}
        label={label}
        optional={optional}
        labelHint={labelHint}
        required={required}
      />

      {prefix ? (
        <div
          className={cn(
            "flex h-11 w-full overflow-hidden rounded-[10px] border bg-white shadow-[0_1px_1px_rgba(15,35,56,0.03)] transition focus-within:border-cyan focus-within:ring-[3px] focus-within:ring-cyan/15 sm:h-10",
            error
              ? "border-danger/60 bg-danger/[0.025]"
              : "border-line hover:border-slate-300",
          )}
        >
          <span className="flex select-none items-center border-r border-line bg-mist/60 px-2.5 text-[11.5px] font-bold text-muted">
            {prefix}
          </span>
          <input
            id={id}
            required={required}
            aria-invalid={error ? true : undefined}
            aria-describedby={describedBy || undefined}
            className="h-full min-w-0 flex-1 bg-transparent px-2.5 text-[16px] font-medium text-ink outline-none placeholder:font-normal placeholder:text-slate-400 sm:text-[13px]"
            {...inputProps}
          />
        </div>
      ) : (
        <input
          id={id}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy || undefined}
          className={cn(
            "field-input",
            error
              ? "border-danger/60 bg-danger/[0.025]"
              : "border-line hover:border-slate-300",
          )}
          {...inputProps}
        />
      )}

      {hint ? (
        <p id={hintId} className="text-[9.5px] leading-4 text-muted/75">
          {hint}
        </p>
      ) : null}
      <FieldError id={errorId} message={error} />
    </div>
  );
}

type TextAreaFieldProps = BaseFieldProps &
  Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "className" | "id"> & {
    id?: string;
  };

export function TextAreaField({
  label,
  error,
  hint,
  optional,
  labelHint,
  containerClassName,
  id: providedId,
  required,
  ...textareaProps
}: TextAreaFieldProps) {
  const generatedId = useId();
  const id = providedId ?? generatedId;
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const describedBy = [hint ? hintId : null, error ? errorId : null]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={cn("space-y-1.5", containerClassName)}>
      <LabelRow
        htmlFor={id}
        label={label}
        optional={optional}
        labelHint={labelHint}
        required={required}
      />
      <textarea
        id={id}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy || undefined}
        className={cn(
          "min-h-[72px] w-full resize-y rounded-[10px] border bg-white px-3 py-2.5 text-[16px] font-medium leading-relaxed text-ink shadow-[0_1px_1px_rgba(15,35,56,0.03)] outline-none transition placeholder:font-normal placeholder:text-slate-400 focus:border-cyan focus:ring-[3px] focus:ring-cyan/15 sm:min-h-[68px] sm:text-[13px]",
          error
            ? "border-danger/60 bg-danger/[0.025]"
            : "border-line hover:border-slate-300",
        )}
        {...textareaProps}
      />
      {hint ? (
        <p id={hintId} className="text-[9.5px] leading-4 text-muted/75">
          {hint}
        </p>
      ) : null}
      <FieldError id={errorId} message={error} />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Radio segments                                                            */
/* -------------------------------------------------------------------------- */

type SegmentOption<T extends string> = {
  value: T;
  label: string;
  icon?: ReactNode;
};

export function SegmentedField<T extends string>({
  legend,
  name,
  value,
  options,
  onChange,
  error,
  columnsClassName = "grid-cols-2",
  optional,
}: {
  legend: string;
  name: string;
  value: T;
  options: readonly SegmentOption<T>[];
  onChange: (value: T) => void;
  error?: string;
  columnsClassName?: string;
  optional?: boolean;
}) {
  const id = useId();
  const errorId = `${id}-error`;

  return (
    <fieldset>
      <legend className="mb-1.5 text-[11px] font-semibold leading-4 text-ink/80">
        {legend}
        {!optional ? (
          <span aria-hidden="true" className="ml-0.5 text-cyan">
            *
          </span>
        ) : null}
      </legend>
      <div className={cn("grid gap-1.5", columnsClassName)}>
        {options.map((option) => {
          const selected = value === option.value;
          return (
            <label
              key={option.value}
              className={cn(
                "flex h-10 cursor-pointer select-none items-center justify-center gap-1.5 rounded-lg border px-2 text-[10.5px] font-semibold transition duration-200 focus-within:ring-2 focus-within:ring-cyan/35 focus-within:ring-offset-1 sm:h-9",
                selected
                  ? "border-navy bg-navy text-white shadow-[0_2px_6px_rgba(10,34,57,0.18)]"
                  : "border-line bg-white text-ink/65 hover:border-cyan/45 hover:bg-cyan-soft/40 hover:text-ink",
              )}
            >
              <input
                type="radio"
                name={name}
                value={option.value}
                checked={selected}
                onChange={() => onChange(option.value)}
                className="sr-only"
                data-invalid={error ? true : undefined}
                aria-describedby={error ? errorId : undefined}
              />
              {option.icon ? (
                <span className={selected ? "text-cyan-300" : "text-muted"}>
                  {option.icon}
                </span>
              ) : null}
              <span className="whitespace-nowrap">{option.label}</span>
            </label>
          );
        })}
      </div>
      <FieldError id={errorId} message={error} />
    </fieldset>
  );
}

export function ServiceSelector({
  value,
  onToggle,
  error,
}: {
  value: Service[];
  onToggle: (service: Service) => void;
  error?: string;
}) {
  const id = useId();
  const errorId = `${id}-error`;

  return (
    <fieldset>
      <legend className="flex w-full items-baseline justify-between gap-2 text-[11px] font-semibold leading-4 text-ink/80">
        <span>
          Select the required services
          <span aria-hidden="true" className="ml-0.5 text-cyan">
            *
          </span>
        </span>
        <span className="text-[8.5px] font-bold uppercase tracking-[0.1em] text-muted/60">
          Multiple
        </span>
      </legend>

      <div className="mt-1.5 grid grid-cols-2 gap-1.5 sm:grid-cols-3">
        {SERVICES.map((service) => {
          const selected = value.includes(service);
          return (
            <label
              key={service}
              className={cn(
                "flex h-9 cursor-pointer select-none items-center gap-1.5 rounded-lg border px-2 transition duration-200 focus-within:ring-2 focus-within:ring-cyan/35 focus-within:ring-offset-1 sm:h-8",
                selected
                  ? "border-navy bg-navy text-white shadow-[0_2px_6px_rgba(10,34,57,0.14)]"
                  : "border-line bg-white text-ink/70 hover:border-cyan/45 hover:bg-cyan-soft/40",
              )}
            >
              <input
                type="checkbox"
                name="services"
                value={service}
                checked={selected}
                onChange={() => onToggle(service)}
                className="sr-only"
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? errorId : undefined}
              />
              <span
                className={cn(
                  "grid size-3.5 shrink-0 place-items-center rounded-[4px] border transition",
                  selected
                    ? "border-cyan bg-cyan text-navy"
                    : "border-slate-300 bg-white text-transparent",
                )}
              >
                <CheckIcon size={9} strokeWidth={3.5} />
              </span>
              <span className="truncate text-[10px] font-semibold leading-none">
                {service}
              </span>
            </label>
          );
        })}
      </div>
      <FieldError id={errorId} message={error} />
    </fieldset>
  );
}

const URGENCY_DOT: Record<Urgency, string> = {
  Emergency: "bg-rose-500",
  Urgent: "bg-amber-500",
  "Within a Few Days": "bg-cyan",
  "Flexible / No Rush": "bg-slate-400",
};

export function UrgencySelector({
  value,
  onChange,
  error,
}: {
  value: Urgency | "";
  onChange: (value: Urgency) => void;
  error?: string;
}) {
  const id = useId();
  const errorId = `${id}-error`;

  return (
    <fieldset>
      <legend className="mb-1.5 text-[11px] font-semibold leading-4 text-ink/80">
        How urgent is it?
        <span aria-hidden="true" className="ml-0.5 text-cyan">
          *
        </span>
      </legend>
      <div className="grid grid-cols-2 gap-1.5">
        {URGENCY_LEVELS.map((urgency) => {
          const selected = value === urgency;
          return (
            <label
              key={urgency}
              className={cn(
                "flex h-9 cursor-pointer select-none items-center gap-1.5 rounded-lg border px-2.5 text-[10px] font-semibold transition duration-200 focus-within:ring-2 focus-within:ring-cyan/35 focus-within:ring-offset-1",
                selected
                  ? "border-navy bg-navy text-white shadow-[0_2px_6px_rgba(10,34,57,0.16)]"
                  : "border-line bg-white text-ink/70 hover:border-cyan/45 hover:bg-cyan-soft/40",
              )}
            >
              <input
                type="radio"
                name="urgency"
                value={urgency}
                checked={selected}
                onChange={() => onChange(urgency)}
                className="sr-only"
                data-invalid={error ? true : undefined}
                aria-describedby={error ? errorId : undefined}
              />
              <span
                className={cn(
                  "size-1.5 shrink-0 rounded-full",
                  URGENCY_DOT[urgency],
                  selected && "ring-2 ring-white/25",
                )}
              />
              <span className="truncate">{urgency}</span>
            </label>
          );
        })}
      </div>
      <FieldError id={errorId} message={error} />
    </fieldset>
  );
}

/* -------------------------------------------------------------------------- */
/*  Helpers                                                                   */
/* -------------------------------------------------------------------------- */

export const PROPERTY_TYPE_OPTIONS: readonly SegmentOption<PropertyType>[] = [
  { value: "Residential", label: "Residential" },
  { value: "Commercial", label: "Commercial" },
  { value: "Industrial", label: "Industrial" },
  { value: "Other", label: "Other" },
];
