// The version must match the pdfjs-dist that pdf-parse pins, or PDFs fail to open.
export const pdfWorkerUrl = new URL(
  "pdfjs-dist/legacy/build/pdf.worker.min.mjs",
  import.meta.url,
).toString();
