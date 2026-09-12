import { describe, expect, it } from "vitest";
import { extractMarkers } from "./markers";

const REPORT = [
  "Sunrise Diagnostics — Comprehensive Panel",
  "Patient: A. Example    Collected: 02 Sep 2026",
  "HbA1c 5.9 % (ref 4.0 - 5.6)",
  "Fasting Glucose 104 mg/dL (ref 70 - 99)",
  "HDL Cholesterol 46 mg/dL",
  "LDL Cholesterol 142 mg/dL",
  "Triglycerides 168 mg/dL",
  "Vitamin D 22 ng/mL",
  "Haemoglobin 13.1 g/dL",
].join("\n");

describe("extractMarkers", () => {
  it("reads the markers a standard panel lists", () => {
    const extraction = extractMarkers(REPORT);

    expect(extraction.readable).toBe(true);
    expect(extraction.markers.hba1c).toBe(5.9);
    expect(extraction.markers.fastingGlucose).toBe(104);
    expect(extraction.markers.hdl).toBe(46);
    expect(extraction.markers.ldl).toBe(142);
    expect(extraction.markers.triglycerides).toBe(168);
    expect(extraction.markers.vitaminD).toBe(22);
    expect(extraction.markers.hemoglobin).toBe(13.1);
  });

  it("leaves markers the report omits as null", () => {
    const extraction = extractMarkers(REPORT);

    expect(extraction.markers.ferritin).toBeNull();
    expect(extraction.markers.crp).toBeNull();
    expect(extraction.detected).not.toContain("ferritin");
  });

  it("converts mmol/L lipid and glucose values to mg/dL", () => {
    const extraction = extractMarkers(
      [
        "Metabolic panel with international units for this laboratory",
        "Fasting Glucose 5.8 mmol/L",
        "Triglycerides 1.9 mmol/L",
      ].join("\n"),
    );

    expect(extraction.markers.fastingGlucose).toBe(104.4);
    expect(extraction.markers.triglycerides).toBe(168.3);
  });

  it("rejects text too short to be a report", () => {
    const extraction = extractMarkers("scanned page");

    expect(extraction.readable).toBe(false);
    expect(extraction.code).toBe("REPORT_TEXT_NOT_READABLE");
  });

  it("rejects a readable document with no supported markers", () => {
    const extraction = extractMarkers(
      "Discharge summary for the patient. Follow up with the clinic in four weeks time please.",
    );

    expect(extraction.readable).toBe(false);
    expect(extraction.code).toBe("NO_SUPPORTED_BLOOD_MARKERS");
  });

  it("flags low confidence when a single marker carries the report", () => {
    const extraction = extractMarkers(
      "Annual review notes for this patient record and the follow up plan. Vitamin D 18 ng/mL",
    );

    expect(extraction.readable).toBe(true);
    expect(extraction.lowConfidence).toBe(true);
  });
});
