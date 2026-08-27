import { describe, expect, it } from 'vitest';
import { detectKetoConditions } from './deficiencyService';

describe('deficiency rules', () => {
  it('applies the documented thresholds', () => {
    const conditions = detectKetoConditions(
      {
        vitamin_d: 29.9,
        vitamin_b12: 299,
        hba1c: 5.7,
        fasting_glucose: 100,
        hdl: 39,
        ldl: 130,
        triglycerides: 150,
        hemoglobin: 13.4,
        ferritin: 29,
        crp: 3.1,
      },
      { gender: 'male' },
    );

    expect(conditions).toEqual(
      expect.arrayContaining([
        'vitamin_d_low',
        'vitamin_b12_low',
        'prediabetes',
        'hdl_low',
        'ldl_high',
        'triglycerides_high',
        'hemoglobin_low',
        'ferritin_low',
        'crp_high',
      ]),
    );
  });
});
