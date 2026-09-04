const PDF_TYPES = new Set(["application/pdf"]);
export const MAX_BLOOD_REPORT_BYTES = 20 * 1024 * 1024;
export const MAX_BLOOD_REPORT_PAGES = 100;

export type InspectedPdf = {
  magicBytesValid: boolean;
  encrypted: boolean;
  pageCount: number;
};

export function validateBloodReport(file: Pick<File, "name" | "size" | "type">) {
  if (!PDF_TYPES.has(file.type) || !file.name.toLowerCase().endsWith(".pdf"))
    return { ok: false as const, reason: "Blood reports must be PDF files." };
  if (file.size > MAX_BLOOD_REPORT_BYTES)
    return { ok: false as const, reason: "Blood reports must be 20 MB or smaller." };
  if (file.size === 0) return { ok: false as const, reason: "The selected PDF is empty." };
  return { ok: true as const };
}

export function validateInspectedPdf(pdf: InspectedPdf) {
  if (!pdf.magicBytesValid)
    return { ok: false as const, reason: "The file contents are not a valid PDF." };
  if (pdf.encrypted)
    return { ok: false as const, reason: "Password-protected PDFs are not supported." };
  if (pdf.pageCount < 1 || pdf.pageCount > MAX_BLOOD_REPORT_PAGES)
    return {
      ok: false as const,
      reason: `Blood reports must contain 1–${MAX_BLOOD_REPORT_PAGES} pages.`,
    };
  return { ok: true as const };
}
