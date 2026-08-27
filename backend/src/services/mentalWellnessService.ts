/**
 * ==============================================================================
 * MENTAL WELLNESS SERVICE
 * ==============================================================================
 * 
 * Service for processing mental wellness check-in data and generating insights.
 * 
 * DISCLAIMER: This service supports self-awareness and wellness insights.
 * It does not diagnose or treat mental health conditions.
 * 
 * ==============================================================================
 */

import type { 
  WellnessCheckIn, 
  WellnessInsights,
  WellnessHealthInputs 
} from '../types';

/**
 * Calculate overall wellness score from check-in data
 */
function calculateWellnessScore(checkIn: WellnessCheckIn): number {
  const { coreMentalState, bodyAndEnergy, cognitivePerformance } = checkIn;
  
  const scores: number[] = [];
  
  if (coreMentalState.overallVibe) scores.push(coreMentalState.overallVibe);
  if (coreMentalState.stressLoad) scores.push(coreMentalState.stressLoad);
  if (coreMentalState.recoverySpeed) scores.push(coreMentalState.recoverySpeed);
  if (bodyAndEnergy.energyMotivation) scores.push(bodyAndEnergy.energyMotivation);
  if (bodyAndEnergy.sleepQuality) scores.push(bodyAndEnergy.sleepQuality);
  if (cognitivePerformance.focusClarity) scores.push(cognitivePerformance.focusClarity);
  
  if (scores.length === 0) return 0;
  
  const averageScore = scores.reduce((a, b) => a + b, 0) / scores.length;
  return Math.round((averageScore / 5) * 100);
}

/**
 * Analyze health inputs for additional insights
 */
function analyzeHealthInputs(healthInputs: WellnessHealthInputs): string[] {
  const insights: string[] = [];
  
  // Vitamin B12 analysis (normal: 300-900 pg/mL)
  if (healthInputs.vitaminB12 !== null) {
    if (healthInputs.vitaminB12 < 300) {
      insights.push('Your Vitamin B12 appears low - this can affect energy and mood. Consider discussing supplementation with your doctor.');
    } else if (healthInputs.vitaminB12 > 900) {
      insights.push('Your Vitamin B12 is high - this is usually not a concern but worth mentioning to your doctor.');
    }
  }
  
  // Vitamin D analysis (normal: 30-100 ng/mL)
  if (healthInputs.vitaminD !== null) {
    if (healthInputs.vitaminD < 20) {
      insights.push('Your Vitamin D is low - this can impact mood, energy, and immune function. Sun exposure and supplementation may help.');
    } else if (healthInputs.vitaminD < 30) {
      insights.push('Your Vitamin D is slightly low - consider more sunlight or discussing supplements with your doctor.');
    }
  }
  
  // Ferritin analysis (normal varies by gender, using general range: 30-300 ng/mL)
  if (healthInputs.ferritin !== null) {
    if (healthInputs.ferritin < 30) {
      insights.push('Your Ferritin appears low - this can cause fatigue and brain fog. Consider an iron-rich diet or supplements.');
    }
  }
  
  // TSH analysis (normal: 0.4-4.0 mIU/L)
  if (healthInputs.tsh !== null) {
    if (healthInputs.tsh > 4.0) {
      insights.push('Your TSH is elevated - this may indicate thyroid issues affecting energy and mood. Please consult your doctor.');
    } else if (healthInputs.tsh < 0.4) {
      insights.push('Your TSH is low - this may affect metabolism and mood. Worth discussing with your doctor.');
    }
  }
  
  // CRP analysis (normal: <3 mg/L, optimal: <1 mg/L)
  if (healthInputs.crp !== null) {
    if (healthInputs.crp > 3) {
      insights.push('Your CRP indicates inflammation - this can impact mental and physical health. Consider anti-inflammatory lifestyle changes.');
    } else if (healthInputs.crp > 1) {
      insights.push('Your CRP shows some inflammation - focus on sleep, stress management, and anti-inflammatory foods.');
    }
  }
  
  return insights;
}

/**
 * Generate wellness insights from check-in data
 */
export function generateInsights(checkIn: WellnessCheckIn): WellnessInsights {
  const { coreMentalState, bodyAndEnergy, cognitivePerformance, openEnded, healthInputs } = checkIn;
  
  const overallScore = calculateWellnessScore(checkIn);
  
  const strengths: string[] = [];
  const areasForAttention: string[] = [];
  const recommendations: string[] = [];
  
  // Analyze Core Mental State
  if (coreMentalState.overallVibe && coreMentalState.overallVibe >= 4) {
    strengths.push('Your overall mental state is positive');
  } else if (coreMentalState.overallVibe && coreMentalState.overallVibe <= 2) {
    areasForAttention.push('Your mental state has been challenging this week');
    recommendations.push('Consider reaching out to friends, family, or a professional for support');
  }
  
  if (coreMentalState.stressLoad && coreMentalState.stressLoad >= 4) {
    strengths.push('You\'re managing stress effectively');
  } else if (coreMentalState.stressLoad && coreMentalState.stressLoad <= 2) {
    areasForAttention.push('Stress levels have been elevated');
    recommendations.push('Try stress-reduction techniques like deep breathing, meditation, or physical exercise');
  }
  
  if (coreMentalState.recoverySpeed && coreMentalState.recoverySpeed >= 4) {
    strengths.push('You bounce back quickly from challenges');
  } else if (coreMentalState.recoverySpeed && coreMentalState.recoverySpeed <= 2) {
    areasForAttention.push('Recovery from stress has been slow');
    recommendations.push('Prioritize rest, self-care, and recovery activities');
  }
  
  // Analyze Body & Energy
  if (bodyAndEnergy.energyMotivation && bodyAndEnergy.energyMotivation >= 4) {
    strengths.push('Your energy levels are great');
  } else if (bodyAndEnergy.energyMotivation && bodyAndEnergy.energyMotivation <= 2) {
    areasForAttention.push('Energy and motivation have been low');
    recommendations.push('Review your diet, sleep schedule, and physical activity levels');
  }
  
  if (bodyAndEnergy.sleepQuality && bodyAndEnergy.sleepQuality >= 4) {
    strengths.push('Your sleep quality is excellent');
  } else if (bodyAndEnergy.sleepQuality && bodyAndEnergy.sleepQuality <= 2) {
    areasForAttention.push('Sleep quality needs improvement');
    recommendations.push('Establish a consistent sleep routine and limit screen time before bed');
  }
  
  // Analyze Cognitive Performance
  if (cognitivePerformance.focusClarity && cognitivePerformance.focusClarity >= 4) {
    strengths.push('Your mental clarity and focus are sharp');
  } else if (cognitivePerformance.focusClarity && cognitivePerformance.focusClarity <= 2) {
    areasForAttention.push('Focus and clarity have been challenging');
    recommendations.push('Take regular breaks, practice mindfulness, and review your workload');
  }
  
  // Analyze open-ended responses for personalization
  if (openEnded.calmHelpers && openEnded.calmHelpers.trim().length > 0) {
    recommendations.push(`Continue doing what helps: ${openEnded.calmHelpers.trim()}`);
  }

  if (openEnded.mentalUnloading && openEnded.mentalUnloading.trim().length > 20) {
    strengths.push('You used journaling to process your thoughts - this is a powerful wellness habit');
    recommendations.push('Regularly "unloading" your thoughts can help reduce mental clutter and stress');
  }
  
  // Add health input insights
  const healthInsights = analyzeHealthInputs(healthInputs);
  recommendations.push(...healthInsights);
  
  // Generate summary
  let summary = '';
  if (overallScore >= 80) {
    summary = 'Great week! You\'re doing well across most wellness areas. Keep up the positive momentum.';
  } else if (overallScore >= 60) {
    summary = 'A decent week with some areas that could use attention. Small improvements can make a big difference.';
  } else if (overallScore >= 40) {
    summary = 'This week has been challenging. Consider focusing on self-care and reaching out for support if needed.';
  } else {
    summary = 'It looks like you\'ve had a tough week. Please prioritize your wellbeing and consider seeking professional support if these feelings persist.';
  }
  
  // Default recommendations if none generated
  if (recommendations.length === 0) {
    recommendations.push('Keep up the good work! Maintain your current wellness habits.');
  }
  
  return {
    overallScore,
    summary,
    strengths,
    areasForAttention,
    recommendations,
  };
}

/**
 * Validate wellness check-in data
 */
export function validateCheckIn(checkIn: WellnessCheckIn): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  
  // Required fields validation
  if (!checkIn.coreMentalState.overallVibe) {
    errors.push('Overall vibe rating is required');
  }
  if (!checkIn.coreMentalState.stressLoad) {
    errors.push('Stress load rating is required');
  }
  if (!checkIn.coreMentalState.recoverySpeed) {
    errors.push('Recovery speed rating is required');
  }
  if (!checkIn.bodyAndEnergy.energyMotivation) {
    errors.push('Energy & motivation rating is required');
  }
  if (!checkIn.bodyAndEnergy.sleepQuality) {
    errors.push('Sleep quality rating is required');
  }
  if (!checkIn.cognitivePerformance.focusClarity) {
    errors.push('Focus & clarity rating is required');
  }
  
  // Rating range validation
  const validateRating = (value: number | null, fieldName: string) => {
    if (value !== null && (value < 1 || value > 5)) {
      errors.push(`${fieldName} must be between 1 and 5`);
    }
  };
  
  validateRating(checkIn.coreMentalState.overallVibe, 'Overall vibe');
  validateRating(checkIn.coreMentalState.stressLoad, 'Stress load');
  validateRating(checkIn.coreMentalState.recoverySpeed, 'Recovery speed');
  validateRating(checkIn.bodyAndEnergy.energyMotivation, 'Energy & motivation');
  validateRating(checkIn.bodyAndEnergy.sleepQuality, 'Sleep quality');
  validateRating(checkIn.cognitivePerformance.focusClarity, 'Focus & clarity');
  
  return {
    valid: errors.length === 0,
    errors,
  };
}
