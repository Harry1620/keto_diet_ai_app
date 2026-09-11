/**
 * Canonical blood marker extraction from report text.
 *
 * Reports are never stored: text reaches this module inside a single action call
 * and is discarded when the call returns. Only the extracted numbers travel on.
 */

export type CanonicalBloodMarkers = {
  vitaminD: number | null;
  vitaminB12: number | null;
  hba1c: number | null;
  fastingGlucose: number | null;
  hdl: number | null;
  ldl: number | null;
  triglycerides: number | null;
  hemoglobin: number | null;
  ferritin: number | null;
  crp: number | null;
};

export type MarkerKey = keyof CanonicalBloodMarkers;

export type MarkerExtraction = {
  markers: CanonicalBloodMarkers;
  readable: boolean;
  code?: "REPORT_TEXT_NOT_READABLE" | "NO_SUPPORTED_BLOOD_MARKERS";
  message?: string;
  detected: MarkerKey[];
  lowConfidence: boolean;
};

const UNREADABLE_MESSAGE =
  "We could not read this PDF as a blood report. Upload a report with selectable text.";
const NO_MARKERS_MESSAGE =
  "This report does not contain markers we can plan against. Try a metabolic or lipid panel.";

const MARKER_DEFINITIONS: {
  key: MarkerKey;
  label: string;
  pattern: RegExp;
  min: number;
  max: number;
}[] = [
  {
    key: "hba1c",
    label: "HbA1c",
    pattern: /\b(?:hba1c|hb\s*a1c|glycated\s+h(?:a)?emoglobin)\b/i,
    min: 3,
    max: 20,
  },
  {
    key: "fastingGlucose",
    label: "Fasting glucose",
    pattern: /\b(?:fasting\s+(?:glucose|blood\s+sugar)|fbs|fasting\s+sugar)\b/i,
    min: 30,
    max: 400,
  },
  {
    key: "vitaminD",
    label: "Vitamin D",
    pattern: /\b(?:vitamin\s*d|25[-\s]?oh\s*vitamin\s*d|25[-\s]?hydroxy\s*vitamin\s*d|vit\s*d)\b/i,
    min: 1,
    max: 200,
  },
  {
    key: "vitaminB12",
    label: "Vitamin B12",
    pattern: /\b(?:vitamin\s*b12|vit\s*b12|b12|cobalamin)\b/i,
    min: 50,
    max: 3000,
  },
  {
    key: "hdl",
    label: "HDL",
    pattern: /\b(?:hdl(?:\s+cholesterol)?|high\s+density\s+lipoprotein)\b/i,
    min: 5,
    max: 200,
  },
  {
    key: "ldl",
    label: "LDL",
    pattern: /\b(?:ldl(?:\s+cholesterol)?|low\s+density\s+lipoprotein)\b/i,
    min: 5,
    max: 400,
  },
  {
    key: "triglycerides",
    label: "Triglycerides",
    pattern: /\b(?:triglycerides?|tg)\b/i,
    min: 20,
    max: 1000,
  },
  {
    key: "hemoglobin",
    label: "Hemoglobin",
    pattern: /\b(?:h(?:a)?emoglobin|hb)\b/i,
    min: 3,
    max: 25,
  },
  {
    key: "ferritin",
    label: "Ferritin",
    pattern: /\b(?:serum\s+)?ferritin\b/i,
    min: 1,
    max: 2000,
  },
  {
    key: "crp",
    label: "CRP",
    pattern: /\b(?:c[-\s]?reactive\s+protein|hs[-\s]?crp|crp)\b/i,
    min: 0,
    max: 300,
  },
];

export const MARKER_LABELS: Record<MarkerKey, string> = MARKER_DEFINITIONS.reduce(
  (labels, marker) => {
    labels[marker.key] = marker.label;
    return labels;
  },
  {} as Record<MarkerKey, string>,
);

export function emptyMarkers(): CanonicalBloodMarkers {
  return {
    vitaminD: null,
    vitaminB12: null,
    hba1c: null,
    fastingGlucose: null,
    hdl: null,
    ldl: null,
    triglycerides: null,
    hemoglobin: null,
    ferritin: null,
    crp: null,
  };
}

/** Indian and European labs report lipids and glucose in mmol/L; targets assume mg/dL. */
function normalizeValue(key: MarkerKey, value: number, context: string): number {
  if (!/\bmmol\s*\/\s*l\b/i.test(context)) return value;
  if (key === "fastingGlucose") return Number((value * 18).toFixed(1));
  if (key === "triglycerides") return Number((value * 88.57).toFixed(1));
  if (key === "hdl" || key === "ldl") return Number((value * 38.67).toFixed(1));
  return value;
}

function candidateValues(lines: string[], marker: (typeof MARKER_DEFINITIONS)[number]): number[] {
  const candidates: number[] = [];
  for (let index = 0; index < lines.length; index += 1) {
    if (!marker.pattern.test(lines[index])) continue;
    const context = lines.slice(index, index + 2).join(" ");
    const value = [...context.matchAll(/(?<![A-Za-z])(\d{1,4}(?:\.\d+)?)/g)]
      .map((match) => normalizeValue(marker.key, Number(match[1]), context))
      .find((candidate) => candidate >= marker.min && candidate <= marker.max);
    if (value !== undefined) candidates.push(value);
  }
  return [...new Set(candidates)];
}

export function extractMarkers(text: string): MarkerExtraction {
  const markers = emptyMarkers();
  const trimmed = text.trim();

  if (trimmed.length < 50) {
    return {
      markers,
      readable: false,
      code: "REPORT_TEXT_NOT_READABLE",
      message: UNREADABLE_MESSAGE,
      detected: [],
      lowConfidence: false,
    };
  }

  const lines = trimmed
    .split(/\r?\n/)
    .map((line) => line.replace(/\s+/g, " ").trim())
    .filter(Boolean);

  let conflicts = 0;
  for (const marker of MARKER_DEFINITIONS) {
    const candidates = candidateValues(lines, marker);
    markers[marker.key] = candidates[0] ?? null;
    if (candidates.length > 1) conflicts += 1;
  }

  const detected = MARKER_DEFINITIONS.filter((marker) => markers[marker.key] !== null).map(
    (marker) => marker.key,
  );

  if (detected.length === 0) {
    return {
      markers,
      readable: false,
      code: "NO_SUPPORTED_BLOOD_MARKERS",
      message: NO_MARKERS_MESSAGE,
      detected,
      lowConfidence: false,
    };
  }

  return {
    markers,
    readable: true,
    detected,
    lowConfidence: conflicts > 0 || detected.length === 1,
  };
}
