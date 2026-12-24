import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import { extractMarkers } from "@convex/meals/lib/markers";
import { describe, expect, it, vi } from "vitest";
import { readReportText } from "./read-report";

// Next resolves the worker's package path at build time; Vitest needs the real file.
vi.mock("./pdf-worker-url", () => ({
  pdfWorkerUrl: pathToFileURL(
    createRequire(import.meta.url).resolve("pdfjs-dist/legacy/build/pdf.worker.min.mjs"),
  ).toString(),
}));

const NODE_ACTION_ARGUMENT_LIMIT = 5 * 1024 * 1024;

/** A one-page PDF with real text, padded with an unused stream to `padding` bytes. */
function reportPdf(lines: string[], padding = 0): File {
  const content = `BT /F1 12 Tf 14 TL 50 750 Td ${lines.map((line) => `(${line}) Tj T*`).join(" ")} ET`;
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
    `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    `<< /Length ${padding} >>\nstream\n${"0".repeat(padding)}\nendstream`,
  ];
  let body = "%PDF-1.4\n";
  const offsets = objects.map((object, index) => {
    const offset = body.length;
    body += `${index + 1} 0 obj\n${object}\nendobj\n`;
    return offset;
  });
  const xref = body.length;
  body += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  body += offsets.map((offset) => `${String(offset).padStart(10, "0")} 00000 n \n`).join("");
  body += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return new File([body], "labs.pdf", { type: "application/pdf" });
}

const REPORT_LINES = [
  "Sample laboratory blood report for testing",
  "HbA1c 6.1 %",
  "Hemoglobin 14.2 g/dL",
  "Triglycerides 180 mg/dL",
];

describe("readReportText", () => {
  it("reduces a report too large for a Convex Node action to its text", async () => {
    const file = reportPdf(REPORT_LINES, 7 * 1024 * 1024);
    expect(file.size).toBeGreaterThan(NODE_ACTION_ARGUMENT_LIMIT);

    const report = await readReportText(file);

    if (!report.ok) throw new Error(report.reason);
    expect(report.text.length).toBeLessThan(1000);
    expect(extractMarkers(report.text).readable).toBe(true);
  });

  it("rejects a file that is not a PDF", async () => {
    const file = new File(["not a pdf"], "labs.pdf", { type: "application/pdf" });
    expect((await readReportText(file)).ok).toBe(false);
  });

  it("explains when the PDF is damaged", async () => {
    const file = new File(["%PDF-1.4 damaged"], "labs.pdf", { type: "application/pdf" });
    expect(await readReportText(file)).toEqual({
      ok: false,
      reason: "We could not read this PDF. Upload a report with selectable text.",
    });
  });
});
