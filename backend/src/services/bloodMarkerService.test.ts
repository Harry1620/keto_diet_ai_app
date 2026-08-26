import { describe, expect, it } from 'vitest';
import { extractCanonicalBloodMarkersFromText } from './bloodMarkerService';

describe('blood marker extraction', () => {
  it('extracts canonical markers and normalizes mmol/L glucose and lipids', () => {
    const result = extractCanonicalBloodMarkersFromText(`
      Laboratory blood report
      HbA1c 5.9 %
      Fasting Glucose 6.0 mmol/L
      HDL Cholesterol 1.3 mmol/L
      LDL Cholesterol 3.0 mmol/L
      Triglycerides 1.5 mmol/L
      Vitamin D 18 ng/mL
      Vitamin B12 220 pg/mL
    `);

    expect(result.validation.readable).toBe(true);
    expect(result.markers.fasting_glucose).toBe(108);
    expect(result.markers.hdl).toBe(50.3);
    expect(result.markers.ldl).toBe(116);
    expect(result.markers.triglycerides).toBe(132.9);
  });

  it('requires confirmation when the same marker has conflicting values', () => {
    const result = extractCanonicalBloodMarkersFromText(`
      Laboratory blood report with repeated testing
      HbA1c 5.8 %
      Vitamin D 18 ng/mL
      Repeat Vitamin D 31 ng/mL
      Vitamin B12 240 pg/mL
    `);

    expect(result.validation.requiresConfirmation).toBe(true);
    expect(result.validation.conflicts).toContainEqual({
      marker: 'vitamin_d',
      values: [18, 31],
    });
  });
});
