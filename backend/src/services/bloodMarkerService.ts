// @ts-expect-error - pdf-parse doesn't have proper type definitions
import pdf from 'pdf-parse';
import { createHash } from 'crypto';
import { CanonicalBloodMarkers } from '../types/ketoPlanning';

export type BloodMarkerExtractionCode =
  | 'REPORT_TEXT_NOT_READABLE'
  | 'NO_SUPPORTED_BLOOD_MARKERS';

export interface CanonicalBloodReportExtraction {
  markers: CanonicalBloodMarkers;
  reportHash: string;
  validation: {
    readable: boolean;
    code?: BloodMarkerExtractionCode;
    detectedMarkers: string[];
    message?: string;
  };
}

const MARKER_DEFINITIONS: Array<{
  key: keyof CanonicalBloodMarkers;
  label: string;
  pattern: RegExp;
  min: number;
  max: number;
}> = [
  {
    key: 'hba1c',
    label: 'HbA1c',
    pattern: /\b(?:hba1c|hb\s*a1c|glycated\s+haemoglobin|glycated\s+hemoglobin)\b/i,
    min: 3,
    max: 20,
  },
  {
    key: 'fasting_glucose',
    label: 'Fasting Glucose',
    pattern: /\b(?:fasting\s+(?:glucose|blood\s+sugar)|fbs|fasting\s+sugar)\b/i,
    min: 30,
    max: 400,
  },
  {
    key: 'vitamin_d',
    label: 'Vitamin D',
    pattern: /\b(?:vitamin\s*d|25[-\s]?oh\s*vitamin\s*d|25[-\s]?hydroxy\s*vitamin\s*d|vit\s*d)\b/i,
    min: 1,
    max: 200,
  },
  {
    key: 'vitamin_b12',
    label: 'Vitamin B12',
    pattern: /\b(?:vitamin\s*b12|vit\s*b12|b12|cobalamin)\b/i,
    min: 50,
    max: 3000,
  },
  {
    key: 'hdl',
    label: 'HDL',
    pattern: /\b(?:hdl|hdl\s+cholesterol|high\s+density\s+lipoprotein)\b/i,
    min: 5,
    max: 200,
  },
  {
    key: 'ldl',
    label: 'LDL',
    pattern: /\b(?:ldl|ldl\s+cholesterol|low\s+density\s+lipoprotein)\b/i,
    min: 5,
    max: 400,
  },
  {
    key: 'triglycerides',
    label: 'Triglycerides',
    pattern: /\b(?:triglycerides|triglyceride|tg)\b/i,
    min: 20,
    max: 1000,
  },
  {
    key: 'hemoglobin',
    label: 'Hemoglobin',
    pattern: /\b(?:hemoglobin|haemoglobin|hb)\b/i,
    min: 3,
    max: 25,
  },
  {
    key: 'ferritin',
    label: 'Ferritin',
    pattern: /\b(?:ferritin|serum\s+ferritin)\b/i,
    min: 1,
    max: 2000,
  },
  {
    key: 'crp',
    label: 'CRP',
    pattern: /\b(?:c[-\s]?reactive\s+protein|hs[-\s]?crp|crp)\b/i,
    min: 0,
    max: 300,
  },
];

function emptyMarkers(): CanonicalBloodMarkers {
  return {
    vitamin_d: null,
    vitamin_b12: null,
    hba1c: null,
    fasting_glucose: null,
    hdl: null,
    ldl: null,
    triglycerides: null,
    hemoglobin: null,
    ferritin: null,
    crp: null,
  };
}

function extractCandidateNumber(
  text: string,
  marker: (typeof MARKER_DEFINITIONS)[number],
): number | null {
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.replace(/\s+/g, ' ').trim())
    .filter(Boolean);

  for (let index = 0; index < lines.length; index += 1) {
    if (!marker.pattern.test(lines[index])) continue;

    const context = lines.slice(index, index + 4).join(' ');
    const numbers = [...context.matchAll(/(?<![A-Za-z])(\d{1,4}(?:\.\d+)?)/g)]
      .map((match) => Number(match[1]))
      .filter((value) => value >= marker.min && value <= marker.max);

    if (numbers.length > 0) return numbers[0];
  }

  return null;
}

function detectedMarkerLabels(markers: CanonicalBloodMarkers): string[] {
  return MARKER_DEFINITIONS.filter(
    (marker) => markers[marker.key] !== null,
  ).map((marker) => marker.label);
}

export function extractCanonicalBloodMarkersFromText(
  text: string,
): Pick<CanonicalBloodReportExtraction, 'markers' | 'validation'> {
  const trimmedText = text.trim();
  const markers = emptyMarkers();

  if (trimmedText.length < 50) {
    return {
      markers,
      validation: {
        readable: false,
        code: 'REPORT_TEXT_NOT_READABLE',
        detectedMarkers: [],
        message:
          'We could not read this PDF as a digital blood report. Please upload a selectable-text PDF.',
      },
    };
  }

  for (const marker of MARKER_DEFINITIONS) {
    markers[marker.key] = extractCandidateNumber(trimmedText, marker);
  }

  const detectedMarkers = detectedMarkerLabels(markers);
  if (detectedMarkers.length === 0) {
    return {
      markers,
      validation: {
        readable: false,
        code: 'NO_SUPPORTED_BLOOD_MARKERS',
        detectedMarkers,
        message:
          'This report does not include supported readable markers for keto planning.',
      },
    };
  }

  return {
    markers,
    validation: {
      readable: true,
      detectedMarkers,
    },
  };
}

export async function extractCanonicalBloodMarkersFromPdf(
  buffer: Buffer,
): Promise<CanonicalBloodReportExtraction> {
  const reportHash = createHash('sha256').update(buffer).digest('hex');

  try {
    const data = await pdf(buffer);
    const text = data.text || '';
    const extraction = extractCanonicalBloodMarkersFromText(text);

    return {
      markers: extraction.markers,
      reportHash,
      validation: extraction.validation,
    };
  } catch (error) {
    console.error('Canonical blood marker extraction failed:', error);
    return {
      markers: emptyMarkers(),
      reportHash,
      validation: {
        readable: false,
        code: 'REPORT_TEXT_NOT_READABLE',
        detectedMarkers: [],
        message:
          'We could not read this PDF as a digital blood report. Please upload a selectable-text PDF.',
      },
    };
  }
}
