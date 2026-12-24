import { validateReportBytes } from "@convex/meals/lib/report";

export type ReportText = { ok: true; text: string } | { ok: false; reason: string };

const UNREADABLE_PDF = "We could not read this PDF. Upload a report with selectable text.";

/**
 * Pulls the text out of a report on the user's device. Only this text is sent to
 * Convex: a scanned lab report can be larger than any Convex argument limit,
 * while its text is a few kilobytes.
 */
export async function readReportText(file: File): Promise<ReportText> {
  const bytes = await file.arrayBuffer();
  const check = validateReportBytes(bytes);
  if (!check.ok) return check;

  // Loaded on demand because the PDF reader is large. A failed download throws,
  // so it is not reported as a problem with the user's file.
  const [{ FormatError, InvalidPDFException, PasswordException, PDFParse }, { pdfWorkerUrl }] =
    await Promise.all([import("pdf-parse"), import("./pdf-worker-url")]);
  PDFParse.setWorker(pdfWorkerUrl);

  const parser = new PDFParse({ data: new Uint8Array(bytes) });
  try {
    const { text } = await parser.getText();
    return { ok: true, text };
  } catch (error) {
    // Deliberately no error detail: it can contain report content.
    if (
      error instanceof InvalidPDFException ||
      error instanceof PasswordException ||
      error instanceof FormatError
    )
      return { ok: false, reason: UNREADABLE_PDF };
    throw error;
  } finally {
    await parser.destroy();
  }
}
