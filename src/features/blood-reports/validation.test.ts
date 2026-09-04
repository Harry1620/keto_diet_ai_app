import { describe, expect, it } from "vitest";
import { validateBloodReport, validateInspectedPdf } from "./validation";

describe("blood report validation", () => {
  it("accepts PDFs only", () => {
    expect(validateBloodReport({ name: "labs.pdf", type: "application/pdf", size: 1200 }).ok).toBe(
      true,
    );
    expect(validateBloodReport({ name: "labs.png", type: "image/png", size: 1200 }).ok).toBe(false);
  });
  it("rejects encrypted or spoofed PDFs after server inspection", () => {
    expect(
      validateInspectedPdf({ magicBytesValid: false, encrypted: false, pageCount: 2 }).ok,
    ).toBe(false);
    expect(validateInspectedPdf({ magicBytesValid: true, encrypted: true, pageCount: 2 }).ok).toBe(
      false,
    );
  });
});
