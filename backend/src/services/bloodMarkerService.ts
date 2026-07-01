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
    extractionMethod?: 'digital_pdf' | 'google_document_ai';
    confidence: number;
    unresolvedMarkers: string[];
    conflicts: Array<{
      marker: keyof CanonicalBloodMarkers;
      values: number[];
    }>;
    requiresConfirmation: boolean;
  };
}

const SCANNED_REPORT_NOT_READABLE_MESSAGE =
  'We could not read this PDF as a blood report. Scanned PDFs are supported when OCR is configured; upload a clearer PDF or configure Document AI OCR.';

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

function normalizeMarkerValue(
  marker: (typeof MARKER_DEFINITIONS)[number],
  value: number,
  context: string,
): number {
  if (!/\bmmol\s*\/\s*l\b/i.test(context)) return value;
  if (marker.key === 'fasting_glucose') return Number((value * 18).toFixed(1));
  if (marker.key === 'triglycerides') return Number((value * 88.57).toFixed(1));
  if (marker.key === 'hdl' || marker.key === 'ldl') {
    return Number((value * 38.67).toFixed(1));
  }
  return value;
}

function extractCandidateNumbers(
  text: string,
  marker: (typeof MARKER_DEFINITIONS)[number],
): number[] {
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.replace(/\s+/g, ' ').trim())
    .filter(Boolean);

  const candidates: number[] = [];
  for (let index = 0; index < lines.length; index += 1) {
    if (!marker.pattern.test(lines[index])) continue;

    const context = lines.slice(index, index + 2).join(' ');
    const numbers = [...context.matchAll(/(?<![A-Za-z])(\d{1,4}(?:\.\d+)?)/g)]
      .map((match) => Number(match[1]))
      .map((value) => normalizeMarkerValue(marker, value, context))
      .filter((value) => value >= marker.min && value <= marker.max);

    if (numbers.length > 0) candidates.push(numbers[0]);
  }

  return [...new Set(candidates)];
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
        message: SCANNED_REPORT_NOT_READABLE_MESSAGE,
        confidence: 0,
        unresolvedMarkers: MARKER_DEFINITIONS.map((marker) => marker.label),
        conflicts: [],
        requiresConfirmation: false,
      },
    };
  }

  const conflicts: CanonicalBloodReportExtraction['validation']['conflicts'] = [];
  for (const marker of MARKER_DEFINITIONS) {
    const candidates = extractCandidateNumbers(trimmedText, marker);
    markers[marker.key] = candidates[0] ?? null;
    if (candidates.length > 1) {
      conflicts.push({ marker: marker.key, values: candidates });
    }
  }

  const detectedMarkers = detectedMarkerLabels(markers);
  const unresolvedMarkers = MARKER_DEFINITIONS.filter(
    (marker) => markers[marker.key] === null,
  ).map((marker) => marker.label);
  if (detectedMarkers.length === 0) {
    return {
      markers,
      validation: {
        readable: false,
        code: 'NO_SUPPORTED_BLOOD_MARKERS',
        detectedMarkers,
        message:
          'This report does not include supported readable markers for keto planning.',
        confidence: 0,
        unresolvedMarkers,
        conflicts,
        requiresConfirmation: false,
      },
    };
  }

  return {
    markers,
    validation: {
      readable: true,
      detectedMarkers,
      confidence:
        conflicts.length > 0 ? 0.55 : detectedMarkers.length === 1 ? 0.7 : 0.95,
      unresolvedMarkers,
      conflicts,
      requiresConfirmation:
        conflicts.length > 0 || detectedMarkers.length === 1,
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
    if (extraction.validation.readable) {
      return {
        markers: extraction.markers,
        reportHash,
        validation: {
          ...extraction.validation,
          extractionMethod: 'digital_pdf',
        },
      };
    }

    const ocrExtraction = await extractWithGoogleDocumentAi(buffer);
    if (ocrExtraction) {
      return {
        markers: ocrExtraction.markers,
        reportHash,
        validation: ocrExtraction.validation,
      };
    }
    return { markers: extraction.markers, reportHash, validation: extraction.validation };
  } catch (error) {
    console.error('Canonical blood marker extraction failed:', error);
    return {
      markers: emptyMarkers(),
      reportHash,
      validation: {
        readable: false,
        code: 'REPORT_TEXT_NOT_READABLE',
        detectedMarkers: [],
        message: SCANNED_REPORT_NOT_READABLE_MESSAGE,
        confidence: 0,
        unresolvedMarkers: MARKER_DEFINITIONS.map((marker) => marker.label),
        conflicts: [],
        requiresConfirmation: false,
      },
    };
  }
}

async function extractWithGoogleDocumentAi(
  buffer: Buffer,
): Promise<Pick<CanonicalBloodReportExtraction, 'markers' | 'validation'> | null> {
  const text = await extractPdfTextWithGoogleDocumentAi(buffer);
  if (!text) return null;

  const extraction = extractCanonicalBloodMarkersFromText(text);
  return {
    markers: extraction.markers,
    validation: {
      ...extraction.validation,
      extractionMethod: 'google_document_ai',
      confidence: extraction.validation.readable
        ? Math.min(extraction.validation.confidence, 0.8)
        : 0,
      requiresConfirmation: extraction.validation.readable,
      message: extraction.validation.readable
        ? undefined
        : extraction.validation.message,
    },
  };
}

export async function extractPdfTextWithGoogleDocumentAi(
  buffer: Buffer,
): Promise<string | null> {
  const projectId = process.env.GOOGLE_DOCUMENT_AI_PROJECT_ID?.trim();
  const location = process.env.GOOGLE_DOCUMENT_AI_LOCATION?.trim();
  const processorId = process.env.GOOGLE_DOCUMENT_AI_PROCESSOR_ID?.trim();
  if (!projectId || !location || !processorId) return null;

  try {
    const { DocumentProcessorServiceClient } = await import(
      '@google-cloud/documentai'
    );
    const serviceAccountJson =
      process.env.GOOGLE_SERVICE_ACCOUNT_JSON?.trim();
    const credentials = serviceAccountJson
      ? (JSON.parse(serviceAccountJson) as {
          client_email: string;
          private_key: string;
        })
      : undefined;
    const client = new DocumentProcessorServiceClient({
      apiEndpoint: `${location}-documentai.googleapis.com`,
      credentials,
    });
    const name = client.processorPath(projectId, location, processorId);
    const [result] = await client.processDocument({
      name,
      rawDocument: {
        content: buffer.toString('base64'),
        mimeType: 'application/pdf',
      },
    });
    return result.document?.text ?? null;
  } catch (error) {
    console.error('Google Document AI blood report OCR failed:', error);
    return null;
  }
}
