import { describe, expect, it } from "vitest";
import {
  MAX_REPORT_BYTES,
  MAX_REPORT_TEXT_LENGTH,
  validateReportBytes,
  validateReportFile,
  validateReportText,
} from "./report";

function pdfBytes(size = 16): ArrayBuffer {
  const bytes = new Uint8Array(size);
  bytes.set([0x25, 0x50, 0x44, 0x46, 0x2d]);
  return bytes.buffer;
}

describe("validateReportFile", () => {
  const pdf = { name: "labs.pdf", size: 1024, type: "application/pdf" };

  it("accepts a PDF within the size limit", () => {
    expect(validateReportFile(pdf)).toEqual({ ok: true });
  });

  it("rejects a non-PDF media type", () => {
    expect(validateReportFile({ ...pdf, type: "image/png" }).ok).toBe(false);
  });

  it("rejects a PDF media type with the wrong extension", () => {
    expect(validateReportFile({ ...pdf, name: "labs.png" }).ok).toBe(false);
  });

  it("rejects an empty file", () => {
    expect(validateReportFile({ ...pdf, size: 0 }).ok).toBe(false);
  });

  it("rejects anything over 10 MB", () => {
    expect(validateReportFile({ ...pdf, size: MAX_REPORT_BYTES }).ok).toBe(true);
    expect(validateReportFile({ ...pdf, size: MAX_REPORT_BYTES + 1 }).ok).toBe(false);
  });
});

describe("validateReportBytes", () => {
  it("accepts bytes that open with the PDF signature", () => {
    expect(validateReportBytes(pdfBytes())).toEqual({ ok: true });
  });

  it("rejects an image renamed as a PDF", () => {
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

    expect(validateReportBytes(png.buffer).ok).toBe(false);
  });

  it("rejects empty and oversized buffers", () => {
    expect(validateReportBytes(new ArrayBuffer(0)).ok).toBe(false);
    expect(validateReportBytes(pdfBytes(MAX_REPORT_BYTES + 1)).ok).toBe(false);
  });
});

describe("validateReportText", () => {
  it("accepts text up to the limit and rejects anything longer", () => {
    expect(validateReportText("a".repeat(MAX_REPORT_TEXT_LENGTH))).toEqual({ ok: true });
    expect(validateReportText("a".repeat(MAX_REPORT_TEXT_LENGTH + 1)).ok).toBe(false);
  });
});
