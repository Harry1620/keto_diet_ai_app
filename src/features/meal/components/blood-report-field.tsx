"use client";

import { validateReportFile } from "@convex/meals/lib/report";
import { FileText, Upload, X } from "lucide-react";
import { useId, useRef } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

function formatSize(bytes: number) {
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export function BloodReportField({
  file,
  error,
  onSelect,
  onError,
}: {
  file: File | null;
  error: string;
  onSelect: (file: File | null) => void;
  onError: (reason: string) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const inputId = useId();
  const errorId = useId();
  const helpId = useId();

  function clear() {
    if (inputRef.current) inputRef.current.value = "";
    onSelect(null);
    onError("");
  }

  return (
    <div className="grid gap-2">
      <label className="text-xs font-bold text-ink-soft" htmlFor={inputId}>
        Blood report PDF
      </label>
      <div
        className={cn(
          "flex min-h-[46px] items-center gap-3 rounded-md border bg-paper px-[13px] py-3",
          file ? "border-leaf" : "border-line",
          error && "border-danger",
        )}
      >
        {file ? <FileText aria-hidden="true" size={17} className="shrink-0 text-leaf" /> : null}
        <span className="min-w-0 flex-1 truncate text-sm font-semibold text-ink">
          {file ? file.name : "No file selected"}
        </span>
        {file ? (
          <>
            <span className="shrink-0 text-xs text-ink-soft">{formatSize(file.size)}</span>
            <Button
              type="button"
              variant="ghost"
              onClick={clear}
              aria-label="Remove selected PDF"
              className="min-h-0 shrink-0 px-1 py-1"
            >
              <X aria-hidden="true" size={16} />
            </Button>
          </>
        ) : (
          <Button
            type="button"
            variant="secondary"
            onClick={() => inputRef.current?.click()}
            className="min-h-0 shrink-0 px-3 py-1.5 text-xs"
          >
            <Upload aria-hidden="true" size={15} />
            Choose PDF
          </Button>
        )}
      </div>
      <input
        ref={inputRef}
        id={inputId}
        type="file"
        accept="application/pdf,.pdf"
        required
        aria-describedby={`${helpId} ${errorId}`}
        aria-invalid={Boolean(error)}
        className="absolute size-px overflow-hidden [clip-path:inset(50%)]"
        onChange={(event) => {
          const selected = event.target.files?.[0];
          if (!selected) {
            clear();
            return;
          }
          const check = validateReportFile(selected);
          if (!check.ok) {
            event.target.value = "";
            onSelect(null);
            onError(check.reason);
            return;
          }
          onSelect(selected);
          onError("");
        }}
      />
      <small id={helpId} className="text-caption text-ink-soft">
        PDF only, up to 10 MB. Read once to build your plan, never stored.
      </small>
      <small id={errorId} role="alert" className="text-caption font-semibold text-danger">
        {error}
      </small>
    </div>
  );
}
