/**
 * ==============================================================================
 * WELLNESS CHECK-IN QUESTIONNAIRE
 * ==============================================================================
 * 
 * A minimal, user-friendly weekly mental wellness check-in designed to
 * extract maximum insight with minimal effort.
 * 
 * Based on the Mental Wellness Check-In Questionnaire specification.
 * 
 * SECTIONS:
 * 1. Core Mental State (Q1-3)
 * 2. Body & Energy (Q4-5)
 * 3. Cognitive Performance (Q6)
 * 4. Optional Open-Ended Questions (Q7-9)
 * 5. Optional Health Inputs
 * 
 * DISCLAIMER: This questionnaire supports self-awareness and wellness insights.
 * It does not diagnose or treat mental health conditions.
 * 
 * ==============================================================================
 */

import { useState } from 'react';
import type {
  WellnessCheckIn,
  WellnessRating,
  WellnessQuestion,
  WellnessInsights,
  CoreMentalState,
  BodyAndEnergy,
  CognitivePerformance,
  OpenEndedResponses,
  HealthInputs,
} from './types';
import { submitCheckIn } from './api';
import '../../App.css';

// ----- QUESTION DEFINITIONS -----
const WELLNESS_QUESTIONS: WellnessQuestion[] = [
  // Core Mental State
  {
    id: 'overallVibe',
    section: 'coreMentalState',
    field: 'overallVibe',
    question: 'Overall vibe: How did you feel mentally most of the week?',
    labels: ['Drained', 'Low', 'Okay', 'Good', 'Great'],
  },
  {
    id: 'stressLoad',
    section: 'coreMentalState',
    field: 'stressLoad',
    question: 'Stress load: How intense did stress feel this week?',
    description: '(1 = Very high stress, 5 = Minimal stress)',
    labels: ['Very high', 'High', 'Moderate', 'Low', 'Minimal'],
  },
  {
    id: 'recoverySpeed',
    section: 'coreMentalState',
    field: 'recoverySpeed',
    question: 'Recovery speed: After stress or effort, how fast did you bounce back?',
    labels: ['Very slow', 'Slow', 'Average', 'Fast', 'Very fast'],
  },
  // Body & Energy
  {
    id: 'energyMotivation',
    section: 'bodyAndEnergy',
    field: 'energyMotivation',
    question: 'Energy & motivation: How energized did you feel during the day?',
    labels: ['Exhausted', 'Low', 'Average', 'Energetic', 'Very energetic'],
  },
  {
    id: 'sleepQuality',
    section: 'bodyAndEnergy',
    field: 'sleepQuality',
    question: 'Sleep quality: How refreshing was your sleep overall?',
    labels: ['Very poor', 'Poor', 'Okay', 'Good', 'Very good'],
  },
  // Cognitive Performance
  {
    id: 'focusClarity',
    section: 'cognitivePerformance',
    field: 'focusClarity',
    question: 'Focus & clarity: How clear and focused did your mind feel?',
    labels: ['Foggy', 'Distracted', 'Manageable', 'Clear', 'Sharp'],
  },
];

// ----- INITIAL STATE -----
const initialCoreMentalState: CoreMentalState = {
  overallVibe: null,
  stressLoad: null,
  recoverySpeed: null,
};

const initialBodyAndEnergy: BodyAndEnergy = {
  energyMotivation: null,
  sleepQuality: null,
};

const initialCognitivePerformance: CognitivePerformance = {
  focusClarity: null,
};

const initialOpenEnded: OpenEndedResponses = {
  calmHelpers: '',
  weekDescription: '',
  booksGenres: '',
};

const initialHealthInputs: HealthInputs = {
  vitaminB12: null,
  vitaminD: null,
  ferritin: null,
  tsh: null,
  crp: null,
};

// ----- HELPER FUNCTIONS -----
function calculateInsights(checkIn: WellnessCheckIn): WellnessInsights {
  const { coreMentalState, bodyAndEnergy, cognitivePerformance } = checkIn;
  
  // Calculate scores
  const scores: number[] = [];
  
  if (coreMentalState.overallVibe) scores.push(coreMentalState.overallVibe);
  if (coreMentalState.stressLoad) scores.push(coreMentalState.stressLoad);
  if (coreMentalState.recoverySpeed) scores.push(coreMentalState.recoverySpeed);
  if (bodyAndEnergy.energyMotivation) scores.push(bodyAndEnergy.energyMotivation);
  if (bodyAndEnergy.sleepQuality) scores.push(bodyAndEnergy.sleepQuality);
  if (cognitivePerformance.focusClarity) scores.push(cognitivePerformance.focusClarity);
  
  const averageScore = scores.length > 0 
    ? scores.reduce((a, b) => a + b, 0) / scores.length 
    : 0;
  
  const overallScore = Math.round((averageScore / 5) * 100);
  
  // Generate insights
  const strengths: string[] = [];
  const areasForAttention: string[] = [];
  const recommendations: string[] = [];
  
  // Analyze each area
  if (coreMentalState.overallVibe && coreMentalState.overallVibe >= 4) {
    strengths.push('Your overall mental state is positive');
  } else if (coreMentalState.overallVibe && coreMentalState.overallVibe <= 2) {
    areasForAttention.push('Your mental state has been challenging');
    recommendations.push('Consider reaching out to friends, family, or a professional for support');
  }
  
  if (coreMentalState.stressLoad && coreMentalState.stressLoad >= 4) {
    strengths.push('You\'re managing stress well');
  } else if (coreMentalState.stressLoad && coreMentalState.stressLoad <= 2) {
    areasForAttention.push('Stress levels have been high');
    recommendations.push('Try stress-reduction techniques like deep breathing or meditation');
  }
  
  if (coreMentalState.recoverySpeed && coreMentalState.recoverySpeed >= 4) {
    strengths.push('You bounce back quickly from challenges');
  } else if (coreMentalState.recoverySpeed && coreMentalState.recoverySpeed <= 2) {
    areasForAttention.push('Recovery from stress has been slow');
    recommendations.push('Prioritize rest and recovery activities');
  }
  
  if (bodyAndEnergy.energyMotivation && bodyAndEnergy.energyMotivation >= 4) {
    strengths.push('Your energy levels are great');
  } else if (bodyAndEnergy.energyMotivation && bodyAndEnergy.energyMotivation <= 2) {
    areasForAttention.push('Energy and motivation have been low');
    recommendations.push('Consider reviewing your diet, sleep schedule, and physical activity');
  }
  
  if (bodyAndEnergy.sleepQuality && bodyAndEnergy.sleepQuality >= 4) {
    strengths.push('Your sleep quality is excellent');
  } else if (bodyAndEnergy.sleepQuality && bodyAndEnergy.sleepQuality <= 2) {
    areasForAttention.push('Sleep quality needs attention');
    recommendations.push('Try establishing a consistent sleep routine and limiting screen time before bed');
  }
  
  if (cognitivePerformance.focusClarity && cognitivePerformance.focusClarity >= 4) {
    strengths.push('Your mental clarity and focus are sharp');
  } else if (cognitivePerformance.focusClarity && cognitivePerformance.focusClarity <= 2) {
    areasForAttention.push('Focus and clarity have been challenging');
    recommendations.push('Consider breaks, mindfulness practices, or reviewing your workload');
  }
  
  // Generate summary
  let summary = '';
  if (overallScore >= 80) {
    summary = 'Great week! You\'re doing well across most wellness areas.';
  } else if (overallScore >= 60) {
    summary = 'A decent week with some areas that could use attention.';
  } else if (overallScore >= 40) {
    summary = 'This week has been challenging. Consider focusing on self-care.';
  } else {
    summary = 'It looks like you\'ve had a tough week. Please prioritize your wellbeing and consider seeking support.';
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

// ----- RATING SELECTOR COMPONENT -----
function RatingSelector({
  question,
  value,
  onChange,
}: {
  question: WellnessQuestion;
  value: WellnessRating | null;
  onChange: (rating: WellnessRating) => void;
}) {
  return (
    <div className="wellness-question">
      <p className="wellness-question-text">{question.question}</p>
      {question.description && (
        <p className="wellness-question-desc">{question.description}</p>
      )}
      <div className="wellness-rating-grid">
        {([1, 2, 3, 4, 5] as WellnessRating[]).map((rating) => (
          <button
            key={rating}
            className={`wellness-rating-btn ${value === rating ? 'wellness-rating-selected' : ''}`}
            onClick={() => onChange(rating)}
            type="button"
          >
            <span className="wellness-rating-number">{rating}</span>
            <span className="wellness-rating-label">{question.labels[rating - 1]}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

// ----- SECTION HEADER COMPONENT -----
function SectionHeader({
  emoji,
  title,
  subtitle,
}: {
  emoji: string;
  title: string;
  subtitle?: string;
}) {
  return (
    <div className="wellness-section-header">
      <span className="wellness-section-emoji">{emoji}</span>
      <h3 className="wellness-section-title">{title}</h3>
      {subtitle && <p className="wellness-section-subtitle">{subtitle}</p>}
    </div>
  );
}

// ----- INSIGHTS DISPLAY COMPONENT -----
function InsightsDisplay({
  insights,
  onReset,
}: {
  insights: WellnessInsights;
  onReset: () => void;
}) {
  const getScoreColor = (score: number) => {
    if (score >= 80) return '#10b981';
    if (score >= 60) return '#f59e0b';
    if (score >= 40) return '#f97316';
    return '#ef4444';
  };

  return (
    <div className="wellness-insights">
      <div className="wellness-insights-header">
        <span className="wellness-insights-emoji">📊</span>
        <h2 className="wellness-insights-title">Your Weekly Insights</h2>
      </div>

      <div className="wellness-score-card">
        <div 
          className="wellness-score-circle"
          style={{ borderColor: getScoreColor(insights.overallScore) }}
        >
          <span className="wellness-score-number">{insights.overallScore}</span>
          <span className="wellness-score-label">/ 100</span>
        </div>
        <p className="wellness-score-summary">{insights.summary}</p>
      </div>

      {insights.strengths.length > 0 && (
        <div className="wellness-insights-section">
          <h4 className="wellness-insights-section-title">
            <span>💪</span> Strengths
          </h4>
          <ul className="wellness-insights-list">
            {insights.strengths.map((item, index) => (
              <li key={index}>{item}</li>
            ))}
          </ul>
        </div>
      )}

      {insights.areasForAttention.length > 0 && (
        <div className="wellness-insights-section">
          <h4 className="wellness-insights-section-title">
            <span>🔍</span> Areas for Attention
          </h4>
          <ul className="wellness-insights-list">
            {insights.areasForAttention.map((item, index) => (
              <li key={index}>{item}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="wellness-insights-section">
        <h4 className="wellness-insights-section-title">
          <span>💡</span> Recommendations
        </h4>
        <ul className="wellness-insights-list">
          {insights.recommendations.map((item, index) => (
            <li key={index}>{item}</li>
          ))}
        </ul>
      </div>

      <div className="wellness-insights-actions">
        <button className="mental-btn-primary" onClick={onReset}>
          Take Another Check-In
        </button>
      </div>

      <p className="wellness-disclaimer">
        ⚠️ This assessment supports self-awareness and wellness insights. 
        It does not diagnose or treat mental health conditions. 
        If you're struggling, please reach out to a mental health professional.
      </p>
    </div>
  );
}

// ----- MAIN WELLNESS CHECK-IN COMPONENT -----
interface WellnessCheckInProps {
  onBack: () => void;
}

function WellnessCheckInComponent({ onBack }: WellnessCheckInProps) {
  const [step, setStep] = useState(1); // 1-4 for form steps, 5 for results
  const [coreMentalState, setCoreMentalState] = useState<CoreMentalState>(initialCoreMentalState);
  const [bodyAndEnergy, setBodyAndEnergy] = useState<BodyAndEnergy>(initialBodyAndEnergy);
  const [cognitivePerformance, setCognitivePerformance] = useState<CognitivePerformance>(initialCognitivePerformance);
  const [openEnded, setOpenEnded] = useState<OpenEndedResponses>(initialOpenEnded);
  const [healthInputs, setHealthInputs] = useState<HealthInputs>(initialHealthInputs);
  const [showHealthInputs, setShowHealthInputs] = useState(false);
  const [insights, setInsights] = useState<WellnessInsights | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const totalSteps = 4;

  const updateCoreMentalState = (field: keyof CoreMentalState, value: WellnessRating) => {
    setCoreMentalState(prev => ({ ...prev, [field]: value }));
  };

  const updateBodyAndEnergy = (field: keyof BodyAndEnergy, value: WellnessRating) => {
    setBodyAndEnergy(prev => ({ ...prev, [field]: value }));
  };

  const updateCognitivePerformance = (field: keyof CognitivePerformance, value: WellnessRating) => {
    setCognitivePerformance(prev => ({ ...prev, [field]: value }));
  };

  const updateOpenEnded = (field: keyof OpenEndedResponses, value: string) => {
    setOpenEnded(prev => ({ ...prev, [field]: value }));
  };

  const updateHealthInputs = (field: keyof HealthInputs, value: string) => {
    const numValue = value === '' ? null : parseFloat(value);
    setHealthInputs(prev => ({ ...prev, [field]: numValue }));
  };

  const canProceed = () => {
    switch (step) {
      case 1:
        return coreMentalState.overallVibe && coreMentalState.stressLoad && coreMentalState.recoverySpeed;
      case 2:
        return bodyAndEnergy.energyMotivation && bodyAndEnergy.sleepQuality;
      case 3:
        return cognitivePerformance.focusClarity;
      case 4:
        return true; // Optional questions
      default:
        return false;
    }
  };

  const handleNext = () => {
    if (step < totalSteps) {
      setStep(step + 1);
    } else {
      handleSubmit();
    }
  };

  const handleBack = () => {
    if (step > 1) {
      setStep(step - 1);
    } else {
      onBack();
    }
  };

  const handleSubmit = async () => {
    setIsSubmitting(true);
    setError(null);
    
    const checkIn: WellnessCheckIn = {
      date: new Date().toISOString(),
      coreMentalState,
      bodyAndEnergy,
      cognitivePerformance,
      openEnded,
      healthInputs,
    };
    
    try {
      // Try to get insights from API
      const response = await submitCheckIn(checkIn);
      
      if (response.success && response.insights) {
        setInsights(response.insights);
      } else {
        // Fallback to local calculation
        const calculatedInsights = calculateInsights(checkIn);
        setInsights(calculatedInsights);
      }
    } catch {
      // Fallback to local calculation on error
      const calculatedInsights = calculateInsights(checkIn);
      setInsights(calculatedInsights);
    }
    
    setIsSubmitting(false);
    setStep(5);
  };

  const handleReset = () => {
    setStep(1);
    setCoreMentalState(initialCoreMentalState);
    setBodyAndEnergy(initialBodyAndEnergy);
    setCognitivePerformance(initialCognitivePerformance);
    setOpenEnded(initialOpenEnded);
    setHealthInputs(initialHealthInputs);
    setShowHealthInputs(false);
    setInsights(null);
    setError(null);
  };

  // Show insights
  if (step === 5 && insights) {
    return (
      <div className="wellness-checkin">
        <InsightsDisplay insights={insights} onReset={handleReset} />
      </div>
    );
  }

  return (
    <div className="wellness-checkin">
      <button className="back-btn" onClick={handleBack}>
        ← {step === 1 ? 'Back to Menu' : 'Previous'}
      </button>

      <div className="wellness-progress">
        <div className="wellness-progress-bar">
          <div 
            className="wellness-progress-fill" 
            style={{ width: `${(step / totalSteps) * 100}%` }}
          />
        </div>
        <span className="wellness-progress-text">Step {step} of {totalSteps}</span>
      </div>

      {/* Step 1: Core Mental State */}
      {step === 1 && (
        <div className="wellness-step">
          <SectionHeader 
            emoji="🧠" 
            title="Core Mental State" 
            subtitle="Answer based on how you felt over the past 7 days"
          />
          
          <RatingSelector
            question={WELLNESS_QUESTIONS.find(q => q.id === 'overallVibe')!}
            value={coreMentalState.overallVibe}
            onChange={(v) => updateCoreMentalState('overallVibe', v)}
          />
          
          <RatingSelector
            question={WELLNESS_QUESTIONS.find(q => q.id === 'stressLoad')!}
            value={coreMentalState.stressLoad}
            onChange={(v) => updateCoreMentalState('stressLoad', v)}
          />
          
          <RatingSelector
            question={WELLNESS_QUESTIONS.find(q => q.id === 'recoverySpeed')!}
            value={coreMentalState.recoverySpeed}
            onChange={(v) => updateCoreMentalState('recoverySpeed', v)}
          />
        </div>
      )}

      {/* Step 2: Body & Energy */}
      {step === 2 && (
        <div className="wellness-step">
          <SectionHeader 
            emoji="⚡" 
            title="Body & Energy" 
            subtitle="How has your physical energy been?"
          />
          
          <RatingSelector
            question={WELLNESS_QUESTIONS.find(q => q.id === 'energyMotivation')!}
            value={bodyAndEnergy.energyMotivation}
            onChange={(v) => updateBodyAndEnergy('energyMotivation', v)}
          />
          
          <RatingSelector
            question={WELLNESS_QUESTIONS.find(q => q.id === 'sleepQuality')!}
            value={bodyAndEnergy.sleepQuality}
            onChange={(v) => updateBodyAndEnergy('sleepQuality', v)}
          />
        </div>
      )}

      {/* Step 3: Cognitive Performance */}
      {step === 3 && (
        <div className="wellness-step">
          <SectionHeader 
            emoji="🎯" 
            title="Cognitive Performance" 
            subtitle="How has your mental clarity been?"
          />
          
          <RatingSelector
            question={WELLNESS_QUESTIONS.find(q => q.id === 'focusClarity')!}
            value={cognitivePerformance.focusClarity}
            onChange={(v) => updateCognitivePerformance('focusClarity', v)}
          />
        </div>
      )}

      {/* Step 4: Optional Questions */}
      {step === 4 && (
        <div className="wellness-step">
          <SectionHeader 
            emoji="📝" 
            title="Optional Questions" 
            subtitle="Share more if you'd like (all optional)"
          />
          
          <div className="wellness-open-question">
            <label className="wellness-open-label">
              What helped you feel calm or okay this week?
            </label>
            <textarea
              className="wellness-textarea"
              placeholder="e.g., Morning walks, talking to friends, music..."
              value={openEnded.calmHelpers}
              onChange={(e) => updateOpenEnded('calmHelpers', e.target.value)}
              rows={2}
            />
          </div>
          
          <div className="wellness-open-question">
            <label className="wellness-open-label">
              One line to describe your week:
            </label>
            <input
              type="text"
              className="wellness-input"
              placeholder="e.g., Productive but tiring..."
              value={openEnded.weekDescription}
              onChange={(e) => updateOpenEnded('weekDescription', e.target.value)}
            />
          </div>
          
          <div className="wellness-open-question">
            <label className="wellness-open-label">
              Books or genres you enjoy (optional):
            </label>
            <input
              type="text"
              className="wellness-input"
              placeholder="e.g., Self-help, fiction, sci-fi..."
              value={openEnded.booksGenres}
              onChange={(e) => updateOpenEnded('booksGenres', e.target.value)}
            />
          </div>

          {/* Optional Health Inputs Toggle */}
          <div className="wellness-health-toggle">
            <button
              type="button"
              className="wellness-toggle-btn"
              onClick={() => setShowHealthInputs(!showHealthInputs)}
            >
              {showHealthInputs ? '▼' : '▶'} Add Health Lab Values (Optional)
            </button>
          </div>

          {showHealthInputs && (
            <div className="wellness-health-inputs">
              <p className="wellness-health-note">
                📋 If you have recent lab results, you can optionally share them for more personalized insights.
              </p>
              
              <div className="wellness-health-grid">
                <div className="wellness-health-field">
                  <label>Vitamin B12 (pg/mL)</label>
                  <input
                    type="number"
                    className="wellness-input-small"
                    placeholder="e.g., 500"
                    value={healthInputs.vitaminB12 ?? ''}
                    onChange={(e) => updateHealthInputs('vitaminB12', e.target.value)}
                  />
                </div>
                
                <div className="wellness-health-field">
                  <label>Vitamin D (ng/mL)</label>
                  <input
                    type="number"
                    className="wellness-input-small"
                    placeholder="e.g., 40"
                    value={healthInputs.vitaminD ?? ''}
                    onChange={(e) => updateHealthInputs('vitaminD', e.target.value)}
                  />
                </div>
                
                <div className="wellness-health-field">
                  <label>Ferritin (ng/mL)</label>
                  <input
                    type="number"
                    className="wellness-input-small"
                    placeholder="e.g., 100"
                    value={healthInputs.ferritin ?? ''}
                    onChange={(e) => updateHealthInputs('ferritin', e.target.value)}
                  />
                </div>
                
                <div className="wellness-health-field">
                  <label>TSH (mIU/L)</label>
                  <input
                    type="number"
                    step="0.01"
                    className="wellness-input-small"
                    placeholder="e.g., 2.5"
                    value={healthInputs.tsh ?? ''}
                    onChange={(e) => updateHealthInputs('tsh', e.target.value)}
                  />
                </div>
                
                <div className="wellness-health-field">
                  <label>CRP (mg/L)</label>
                  <input
                    type="number"
                    step="0.1"
                    className="wellness-input-small"
                    placeholder="e.g., 1.0"
                    value={healthInputs.crp ?? ''}
                    onChange={(e) => updateHealthInputs('crp', e.target.value)}
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Navigation Buttons */}
      <div className="wellness-nav">
        {error && <p className="wellness-error">{error}</p>}
        <button 
          className="mental-btn-primary"
          onClick={handleNext}
          disabled={!canProceed() || isSubmitting}
        >
          {isSubmitting ? 'Processing...' : (step === totalSteps ? 'See My Insights' : 'Continue')}
        </button>
      </div>

      <p className="wellness-privacy">
        🔒 Your responses stay private on your device
      </p>
    </div>
  );
}

export default WellnessCheckInComponent;
