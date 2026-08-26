import {
  CanonicalBloodMarkers,
  KetoCondition,
  KetoUserProfile,
} from '../types/ketoPlanning';

export function detectKetoConditions(
  markers: CanonicalBloodMarkers,
  profile?: Pick<KetoUserProfile, 'gender'>,
): KetoCondition[] {
  const conditions: KetoCondition[] = [];

  if (markers.vitamin_d !== null && markers.vitamin_d < 30) {
    conditions.push('vitamin_d_low');
  }

  if (markers.vitamin_b12 !== null && markers.vitamin_b12 < 300) {
    conditions.push('vitamin_b12_low');
  }

  const hasPrediabeticHba1c =
    markers.hba1c !== null && markers.hba1c >= 5.7 && markers.hba1c <= 6.4;
  const hasPrediabeticGlucose =
    markers.fasting_glucose !== null &&
    markers.fasting_glucose >= 100 &&
    markers.fasting_glucose <= 125;
  if (hasPrediabeticHba1c || hasPrediabeticGlucose) {
    conditions.push('prediabetes');
  }

  const hasDiabeticHba1c = markers.hba1c !== null && markers.hba1c >= 6.5;
  const hasDiabeticGlucose =
    markers.fasting_glucose !== null && markers.fasting_glucose >= 126;
  if (hasDiabeticHba1c || hasDiabeticGlucose) {
    conditions.push('diabetes_range');
  }

  if (markers.hdl !== null) {
    const lowHdlThreshold = profile?.gender === 'female' ? 50 : 40;
    if (markers.hdl < lowHdlThreshold) conditions.push('hdl_low');
  }

  if (markers.ldl !== null && markers.ldl >= 130) {
    conditions.push('ldl_high');
  }

  if (markers.triglycerides !== null && markers.triglycerides >= 150) {
    conditions.push('triglycerides_high');
  }

  if (markers.hemoglobin !== null) {
    const lowHemoglobinThreshold = profile?.gender === 'male' ? 13.5 : 12;
    if (markers.hemoglobin < lowHemoglobinThreshold) {
      conditions.push('hemoglobin_low');
    }
  }

  if (markers.ferritin !== null && markers.ferritin < 30) {
    conditions.push('ferritin_low');
  }

  if (markers.crp !== null && markers.crp > 3) {
    conditions.push('crp_high');
  }

  return conditions;
}
