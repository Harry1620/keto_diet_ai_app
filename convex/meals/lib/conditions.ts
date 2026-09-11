/**
 * Threshold rules over extracted markers, plus the three snapshot groups the
 * planner renders. Groups with no data say so rather than disappearing.
 */

import { type CanonicalBloodMarkers, MARKER_LABELS, type MarkerKey } from "./markers";

export type Gender = "female" | "male" | "other";

export type KetoCondition =
  | "vitaminDLow"
  | "vitaminB12Low"
  | "prediabetes"
  | "diabetesRange"
  | "hdlLow"
  | "ldlHigh"
  | "triglyceridesHigh"
  | "hemoglobinLow"
  | "ferritinLow"
  | "crpHigh";

export type SignalGroup = {
  key: "bloodSugar" | "cholesterol" | "vitaminsAndIron";
  label: string;
  readings: { label: string; value: number; unit: string }[];
  flag: string | null;
  emptyMessage: string;
};

export const CONDITION_LABELS: Record<KetoCondition, string> = {
  vitaminDLow: "Vitamin D below range",
  vitaminB12Low: "Vitamin B12 below range",
  prediabetes: "Prediabetes range",
  diabetesRange: "Diabetes range",
  hdlLow: "HDL below range",
  ldlHigh: "LDL above range",
  triglyceridesHigh: "Triglycerides above range",
  hemoglobinLow: "Hemoglobin below range",
  ferritinLow: "Ferritin below range",
  crpHigh: "Inflammation marker raised",
};

const MARKER_UNITS: Record<MarkerKey, string> = {
  vitaminD: "ng/mL",
  vitaminB12: "pg/mL",
  hba1c: "%",
  fastingGlucose: "mg/dL",
  hdl: "mg/dL",
  ldl: "mg/dL",
  triglycerides: "mg/dL",
  hemoglobin: "g/dL",
  ferritin: "ng/mL",
  crp: "mg/L",
};

export function detectConditions(markers: CanonicalBloodMarkers, gender: Gender): KetoCondition[] {
  const conditions: KetoCondition[] = [];

  if (markers.vitaminD !== null && markers.vitaminD < 30) conditions.push("vitaminDLow");
  if (markers.vitaminB12 !== null && markers.vitaminB12 < 300) conditions.push("vitaminB12Low");

  const prediabeticHba1c = markers.hba1c !== null && markers.hba1c >= 5.7 && markers.hba1c <= 6.4;
  const prediabeticGlucose =
    markers.fastingGlucose !== null &&
    markers.fastingGlucose >= 100 &&
    markers.fastingGlucose <= 125;
  if (prediabeticHba1c || prediabeticGlucose) conditions.push("prediabetes");

  const diabeticHba1c = markers.hba1c !== null && markers.hba1c >= 6.5;
  const diabeticGlucose = markers.fastingGlucose !== null && markers.fastingGlucose >= 126;
  if (diabeticHba1c || diabeticGlucose) conditions.push("diabetesRange");

  if (markers.hdl !== null && markers.hdl < (gender === "female" ? 50 : 40))
    conditions.push("hdlLow");
  if (markers.ldl !== null && markers.ldl >= 130) conditions.push("ldlHigh");
  if (markers.triglycerides !== null && markers.triglycerides >= 150)
    conditions.push("triglyceridesHigh");
  if (markers.hemoglobin !== null && markers.hemoglobin < (gender === "male" ? 13.5 : 12))
    conditions.push("hemoglobinLow");
  if (markers.ferritin !== null && markers.ferritin < 30) conditions.push("ferritinLow");
  if (markers.crp !== null && markers.crp > 3) conditions.push("crpHigh");

  return conditions;
}

function readings(markers: CanonicalBloodMarkers, keys: MarkerKey[]) {
  return keys
    .filter((key) => markers[key] !== null)
    .map((key) => ({
      label: MARKER_LABELS[key],
      value: markers[key] as number,
      unit: MARKER_UNITS[key],
    }));
}

function firstConditionLabel(
  conditions: KetoCondition[],
  candidates: KetoCondition[],
): string | null {
  const match = candidates.find((condition) => conditions.includes(condition));
  return match ? CONDITION_LABELS[match] : null;
}

/**
 * Blood pressure is deliberately absent: no lab panel carries it, so a tile for
 * it could only ever read "no data". Vitamins and iron take that slot instead.
 */
export function buildSignalGroups(
  markers: CanonicalBloodMarkers,
  conditions: KetoCondition[],
): SignalGroup[] {
  return [
    {
      key: "bloodSugar",
      label: "Blood sugar",
      readings: readings(markers, ["hba1c", "fastingGlucose"]),
      flag: firstConditionLabel(conditions, ["diabetesRange", "prediabetes"]),
      emptyMessage: "No glucose data in this report",
    },
    {
      key: "cholesterol",
      label: "Cholesterol",
      readings: readings(markers, ["ldl", "hdl", "triglycerides"]),
      flag: firstConditionLabel(conditions, ["ldlHigh", "triglyceridesHigh", "hdlLow"]),
      emptyMessage: "No cholesterol data in this report",
    },
    {
      key: "vitaminsAndIron",
      label: "Vitamins and iron",
      readings: readings(markers, ["vitaminD", "vitaminB12", "hemoglobin", "ferritin"]),
      flag: firstConditionLabel(conditions, [
        "vitaminDLow",
        "vitaminB12Low",
        "hemoglobinLow",
        "ferritinLow",
      ]),
      emptyMessage: "No vitamin or iron data in this report",
    },
  ];
}
