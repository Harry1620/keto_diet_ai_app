/**
 * Blood report file rules, shared by the browser and the generate action. The
 * browser check is a courtesy; the action re-runs these before parsing.
 *
 * The 10 MB ceiling is load-bearing: the report travels as an action argument
 * rather than a stored file, and Convex caps arguments at 16 MiB once encoded.
 */

export const MAX_REPORT_BYTES = 10 * 1024 * 1024;

const PDF_MAGIC_BYTES = [0x25, 0x50, 0x44, 0x46, 0x2d]; // %PDF-

export type ReportCheck = { ok: true } | { ok: false; reason: string };

export function validateReportFile(file: {
  name: string;
  size: number;
  type: string;
}): ReportCheck {
  if (file.type !== "application/pdf" || !file.name.toLowerCase().endsWith(".pdf"))
    return { ok: false, reason: "Blood reports must be PDF files." };
  if (file.size === 0) return { ok: false, reason: "The selected PDF is empty." };
  if (file.size > MAX_REPORT_BYTES)
    return { ok: false, reason: "Blood reports must be 10 MB or smaller." };
  return { ok: true };
}

export function hasPdfMagicBytes(bytes: ArrayBuffer): boolean {
  const head = new Uint8Array(bytes.slice(0, PDF_MAGIC_BYTES.length));
  return PDF_MAGIC_BYTES.every((byte, index) => head[index] === byte);
}

export function validateReportBytes(bytes: ArrayBuffer): ReportCheck {
  if (bytes.byteLength === 0) return { ok: false, reason: "The selected PDF is empty." };
  if (bytes.byteLength > MAX_REPORT_BYTES)
    return { ok: false, reason: "Blood reports must be 10 MB or smaller." };
  if (!hasPdfMagicBytes(bytes))
    return { ok: false, reason: "The file contents are not a valid PDF." };
  return { ok: true };
}
