"use client";

/* eslint-disable @next/next/no-img-element */

import { useId, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import {
  ACCEPT_ATTRIBUTE,
  FILE_FORMAT_LABEL,
  MAX_FILES,
  MAX_FILE_MB,
  MAX_TOTAL_MB,
} from "@/lib/form-config";
import { formatFileSize } from "@/lib/files";
import {
  AlertIcon,
  CheckIcon,
  FileIcon,
  LoaderIcon,
  UploadIcon,
  XIcon,
} from "./icons";

export type AttachmentStatus = "ready" | "uploading" | "done" | "error";

export type AttachmentItem = {
  id: string;
  file: File;
  previewUrl?: string;
  status: AttachmentStatus;
};

type FileUploaderProps = {
  items: AttachmentItem[];
  error?: string;
  disabled?: boolean;
  label?: string;
  onAdd: (files: File[]) => void;
  onRemove: (id: string) => void;
};

export function FileUploader({
  items,
  error,
  disabled,
  label,
  onAdd,
  onRemove,
}: FileUploaderProps) {
  const inputId = useId();
  const errorId = `${inputId}-error`;
  const helpId = `${inputId}-help`;
  const inputRef = useRef<HTMLInputElement>(null);
  const dragDepth = useRef(0);
  const [dragging, setDragging] = useState(false);

  const totalBytes = items.reduce((sum, item) => sum + item.file.size, 0);

  function handleFiles(fileList: FileList | null) {
    if (!fileList || disabled) return;
    onAdd(Array.from(fileList));
    if (inputRef.current) inputRef.current.value = "";
  }

  return (
    <div>
      <label
        htmlFor={inputId}
        onClick={(event) => {
          if (disabled) event.preventDefault();
        }}
        onDragEnter={(event) => {
          event.preventDefault();
          dragDepth.current += 1;
          if (!disabled) setDragging(true);
        }}
        onDragOver={(event) => event.preventDefault()}
        onDragLeave={(event) => {
          event.preventDefault();
          dragDepth.current -= 1;
          if (dragDepth.current <= 0) setDragging(false);
        }}
        onDrop={(event) => {
          event.preventDefault();
          dragDepth.current = 0;
          setDragging(false);
          handleFiles(event.dataTransfer.files);
        }}
        className={cn(
          "group relative flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed px-3 py-4 text-center transition duration-200 focus-within:ring-2 focus-within:ring-cyan/25 focus-within:ring-offset-2",
          dragging
            ? "border-cyan bg-cyan-soft/80 shadow-[inset_0_0_0_1px_rgba(10,166,194,0.25)]"
            : "border-line bg-mist/45 hover:border-cyan/50 hover:bg-cyan-soft/35",
          disabled && "pointer-events-none opacity-60",
          error && "border-danger/40 bg-danger/[0.02]",
        )}
      >
        <input
          ref={inputRef}
          id={inputId}
          type="file"
          multiple
          accept={ACCEPT_ATTRIBUTE}
          disabled={disabled}
          onChange={(event) => handleFiles(event.target.files)}
          className="sr-only"
          aria-describedby={`${helpId}${error ? ` ${errorId}` : ""}`}
          aria-invalid={error ? true : undefined}
        />

        <span
          className={cn(
            "mb-2 grid size-9 place-items-center rounded-full border shadow-sm transition",
            dragging
              ? "border-cyan/40 bg-white text-cyan-deep"
              : "border-line bg-white text-cyan-deep group-hover:border-cyan/30",
          )}
        >
          <UploadIcon size={17} />
        </span>

        <p className="text-[11.5px] font-bold leading-4 text-ink">
          {dragging ? "Drop files to attach" : (label ?? "Drag photos or PDFs here")}
        </p>
        <p className="mt-0.5 text-[9.5px] leading-4 text-muted">
          {label ? "Drag & drop, or " : "or "}
          <span className="font-semibold text-cyan-deep underline decoration-cyan/30 underline-offset-2">
            browse your files
          </span>
        </p>
        <p id={helpId} className="mt-1 text-[8.5px] font-medium leading-3.5 text-muted/65">
          {FILE_FORMAT_LABEL} · up to {MAX_FILES} files · {MAX_FILE_MB} MB each ·{" "}
          {MAX_TOTAL_MB} MB total
        </p>
      </label>

      {error ? (
        <p
          id={errorId}
          role="alert"
          className="mt-1.5 flex items-start gap-1.5 rounded-lg bg-danger/[0.06] px-2 py-1.5 text-[9.5px] font-semibold leading-4 text-danger"
        >
          <AlertIcon size={13} className="mt-px shrink-0" />
          <span>{error}</span>
        </p>
      ) : null}

      {items.length > 0 ? (
        <div className="mt-2.5">
          <div className="mb-1.5 flex items-center justify-between gap-2 px-0.5">
            <span className="text-[8.5px] font-bold uppercase tracking-[0.12em] text-muted/70">
              Attached · {items.length}
            </span>
            <span className="text-[8.5px] font-medium text-muted/60">
              {formatFileSize(totalBytes)} of {MAX_TOTAL_MB} MB
            </span>
          </div>

          <ul className="thin-scrollbar max-h-[154px] space-y-1.5 overflow-y-auto pr-1">
            {items.map((item) => (
              <li
                key={item.id}
                className="flex items-center gap-2.5 rounded-lg border border-line/90 bg-white p-1.5 shadow-[0_1px_2px_rgba(15,35,56,0.03)]"
              >
                {item.previewUrl ? (
                  <img
                    src={item.previewUrl}
                    alt=""
                    className="size-9 shrink-0 rounded-md object-cover ring-1 ring-line"
                  />
                ) : (
                  <span className="grid size-9 shrink-0 place-items-center rounded-md bg-rose-50 text-rose-500 ring-1 ring-rose-100">
                    <FileIcon size={16} />
                  </span>
                )}

                <div className="min-w-0 flex-1">
                  <p className="truncate text-[10px] font-semibold leading-4 text-ink">
                    {item.file.name}
                  </p>
                  <p className="text-[8.5px] leading-3.5 text-muted/70">
                    {formatFileSize(item.file.size)}
                    {item.file.type === "application/pdf" ? " · PDF" : ""}
                  </p>
                </div>

                {item.status === "uploading" ? (
                  <span
                    className="mr-1 grid size-6 place-items-center text-cyan-deep"
                    role="status"
                  >
                    <LoaderIcon size={14} />
                    <span className="sr-only">Uploading {item.file.name}</span>
                  </span>
                ) : item.status === "done" ? (
                  <span className="mr-1 grid size-6 place-items-center text-success">
                    <CheckIcon size={14} />
                    <span className="sr-only">Uploaded {item.file.name}</span>
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => onRemove(item.id)}
                    disabled={disabled}
                    className="grid size-6 shrink-0 place-items-center rounded-md text-muted/60 transition hover:bg-danger/[0.07] hover:text-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan/40 disabled:cursor-not-allowed disabled:opacity-40"
                    aria-label={`Remove ${item.file.name}`}
                  >
                    <XIcon size={12} />
                  </button>
                )}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
