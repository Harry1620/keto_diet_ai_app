import { describe, expect, it } from 'vitest';
import {
  extractCanonicalBloodMarkersFromPdf,
  extractCanonicalBloodMarkersFromText,
} from './bloodMarkerService';

function createTextPdf(lines: string[]): Buffer {
  const escapedLines = lines.map((line) =>
    line.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)'),
  );
  const content = [
    'BT',
    '/F1 12 Tf',
    '72 720 Td',
    ...escapedLines.flatMap((line, index) => [
      ...(index > 0 ? ['0 -20 Td'] : []),
      `(${line}) Tj`,
    ]),
    'ET',
  ].join('\n');
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    `<< /Length ${Buffer.byteLength(content)} >>\nstream\n${content}\nendstream`,
  ];

  let source = '%PDF-1.4\n';
  const offsets = [0];
  objects.forEach((object, index) => {
    offsets.push(Buffer.byteLength(source));
    source += `${index + 1} 0 obj\n${object}\nendobj\n`;
  });
  const xrefOffset = Buffer.byteLength(source);
  source += `xref\n0 ${objects.length + 1}\n`;
  source += '0000000000 65535 f \n';
  source += offsets
    .slice(1)
    .map((offset) => `${String(offset).padStart(10, '0')} 00000 n \n`)
    .join('');
  source += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;
  return Buffer.from(source);
}

describe('blood marker extraction', () => {
  it('extracts markers from a real PDF buffer', async () => {
    const result = await extractCanonicalBloodMarkersFromPdf(createTextPdf([
      'Blood chemistry report for wellness planning',
      'HbA1c 5.9 percent',
      'Vitamin D 24 ng per mL',
      'Vitamin B12 410 pg per mL',
    ]));

    expect(result.validation.readable).toBe(true);
    expect(result.validation.extractionMethod).toBe('digital_pdf');
    expect(result.markers).toMatchObject({
      hba1c: 5.9,
      vitamin_d: 24,
      vitamin_b12: 410,
    });
  });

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
