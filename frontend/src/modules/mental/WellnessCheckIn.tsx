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
  mentalUnloading: '',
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
// Using the same card-style as situation-card from MentalPage
function RatingSelector({
  question,
  value,
  onChange,
  questionNumber,
}: {
  question: WellnessQuestion;
  value: WellnessRating | null;
  onChange: (rating: WellnessRating) => void;
  questionNumber: number;
}) {
  // Emoji mapping for each rating level
  const ratingEmojis: Record<number, string[]> = {
    // Different emoji sets based on question type
    1: ['😫', '😔', '😐', '🙂', '😊'], // overallVibe
    2: ['🔥', '😰', '😤', '😌', '✨'], // stressLoad (reversed - 1 is high stress)
    3: ['🐢', '🐌', '🚶', '🏃', '⚡'], // recoverySpeed
    4: ['😴', '😪', '😐', '💪', '🚀'], // energyMotivation
    5: ['😵', '😩', '😐', '😴', '💤'], // sleepQuality
    6: ['🌫️', '😵‍💫', '🤔', '👁️', '🎯'], // focusClarity
  };

  const emojis = ratingEmojis[questionNumber] || ['1️⃣', '2️⃣', '3️⃣', '4️⃣', '5️⃣'];

  return (
    <div className="action-card" style={{ cursor: 'default' }}>
      <div className="action-card-header">
        <span className="action-emoji">{emojis[2]}</span>
        <span className="action-duration">Q{questionNumber}</span>
      </div>
      <h3 className="action-title">{question.question}</h3>
      {question.description && (
        <p className="action-description">{question.description}</p>
      )}
      <div className="situations-grid" style={{ marginTop: '16px' }}>
        {([1, 2, 3, 4, 5] as WellnessRating[]).map((rating) => (
          <button
            key={rating}
            className={`situation-card ${value === rating ? 'situation-card-selected' : ''}`}
            onClick={() => onChange(rating)}
            type="button"
            style={{ padding: '12px 8px' }}
          >
            <span className="situation-emoji" style={{ fontSize: '28px' }}>{emojis[rating - 1]}</span>
            <span className="situation-label" style={{ fontSize: '13px' }}>{rating}</span>
            <span className="situation-desc" style={{ fontSize: '10px' }}>{question.labels[rating - 1]}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

// ----- SECTION HEADER COMPONENT -----
// Matching the mental-header style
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
    <div className="mental-header">
      <span className="page-icon-large">{emoji}</span>
      <h1 className="mental-title">{title}</h1>
      {subtitle && <p className="mental-subtitle">{subtitle}</p>}
    </div>
  );
}

// ----- INSIGHTS DISPLAY COMPONENT -----
// Using the same card style as the mental health page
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

  const getScoreEmoji = (score: number) => {
    if (score >= 80) return '🌟';
    if (score >= 60) return '👍';
    if (score >= 40) return '💪';
    return '🤗';
  };

  return (
    <div className="mental-page">
      <div className="mental-header">
        <span className="page-icon-large">📊</span>
        <h1 className="mental-title">Your Weekly Insights</h1>
        <p className="mental-subtitle">Here's how you've been doing</p>
      </div>

      {/* Score Card */}
      <div className="action-card" style={{ textAlign: 'center', marginBottom: '16px' }}>
        <div style={{ 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'center', 
          gap: '16px',
          marginBottom: '16px'
        }}>
          <span style={{ fontSize: '64px' }}>{getScoreEmoji(insights.overallScore)}</span>
          <div>
            <div style={{ 
              fontSize: '48px', 
              fontWeight: '800', 
              color: getScoreColor(insights.overallScore),
              lineHeight: 1 
            }}>
              {insights.overallScore}
            </div>
            <div style={{ fontSize: '14px', color: 'var(--text-muted)' }}>/ 100</div>
          </div>
        </div>
        <p className="action-description" style={{ fontSize: '15px', margin: 0 }}>
          {insights.summary}
        </p>
      </div>

      <div className="actions-grid">
        {insights.strengths.length > 0 && (
          <div className="action-card">
            <div className="action-card-header">
              <span className="action-emoji">💪</span>
              <span className="action-duration">{insights.strengths.length} items</span>
            </div>
            <h3 className="action-title">Strengths</h3>
            {insights.strengths.map((item, index) => (
              <p key={index} className="action-description" style={{ marginBottom: '8px' }}>
                ✓ {item}
              </p>
            ))}
          </div>
        )}

        {insights.areasForAttention.length > 0 && (
          <div className="action-card">
            <div className="action-card-header">
              <span className="action-emoji">🔍</span>
              <span className="action-duration">{insights.areasForAttention.length} items</span>
            </div>
            <h3 className="action-title">Areas for Attention</h3>
            {insights.areasForAttention.map((item, index) => (
              <p key={index} className="action-description" style={{ marginBottom: '8px' }}>
                • {item}
              </p>
            ))}
          </div>
        )}

        <div className="action-card">
          <div className="action-card-header">
            <span className="action-emoji">💡</span>
            <span className="action-duration">{insights.recommendations.length} tips</span>
          </div>
          <h3 className="action-title">Recommendations</h3>
          {insights.recommendations.map((item, index) => (
            <p key={index} className="action-description" style={{ marginBottom: '8px' }}>
              → {item}
            </p>
          ))}
        </div>
      </div>

      <div className="breathing-buttons" style={{ marginTop: '24px' }}>
        <button className="mental-btn-primary" onClick={onReset}>
          🔄 Take Another Check-In
        </button>
      </div>

      <p className="mental-disclaimer">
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
    return <InsightsDisplay insights={insights} onReset={handleReset} />;
  }

  return (
    <div className="mental-page">
      <button className="back-btn" onClick={handleBack}>
        ← {step === 1 ? 'Back to Menu' : 'Previous'}
      </button>

      {/* Progress indicator using situation badge style */}
      <div style={{ textAlign: 'center', marginBottom: '16px' }}>
        <span className="situation-badge">
          Step {step} of {totalSteps}
        </span>
        <div style={{ 
          display: 'flex', 
          gap: '8px', 
          justifyContent: 'center', 
          marginTop: '12px' 
        }}>
          {[1, 2, 3, 4].map((s) => (
            <div 
              key={s}
              style={{
                width: '40px',
                height: '4px',
                borderRadius: '2px',
                background: s <= step ? 'var(--accent)' : 'var(--ring-bg)',
                transition: 'background 0.3s ease'
              }}
            />
          ))}
        </div>
      </div>

      {/* Step 1: Core Mental State */}
      {step === 1 && (
        <div className="actions-grid">
          <SectionHeader 
            emoji="🧠" 
            title="Core Mental State" 
            subtitle="Answer based on how you felt over the past 7 days"
          />
          
          <RatingSelector
            question={WELLNESS_QUESTIONS.find(q => q.id === 'overallVibe')!}
            value={coreMentalState.overallVibe}
            onChange={(v) => updateCoreMentalState('overallVibe', v)}
            questionNumber={1}
          />
          
          <RatingSelector
            question={WELLNESS_QUESTIONS.find(q => q.id === 'stressLoad')!}
            value={coreMentalState.stressLoad}
            onChange={(v) => updateCoreMentalState('stressLoad', v)}
            questionNumber={2}
          />
          
          <RatingSelector
            question={WELLNESS_QUESTIONS.find(q => q.id === 'recoverySpeed')!}
            value={coreMentalState.recoverySpeed}
            onChange={(v) => updateCoreMentalState('recoverySpeed', v)}
            questionNumber={3}
          />
        </div>
      )}

      {/* Step 2: Body & Energy */}
      {step === 2 && (
        <div className="actions-grid">
          <SectionHeader 
            emoji="⚡" 
            title="Body & Energy" 
            subtitle="How has your physical energy been?"
          />
          
          <RatingSelector
            question={WELLNESS_QUESTIONS.find(q => q.id === 'energyMotivation')!}
            value={bodyAndEnergy.energyMotivation}
            onChange={(v) => updateBodyAndEnergy('energyMotivation', v)}
            questionNumber={4}
          />
          
          <RatingSelector
            question={WELLNESS_QUESTIONS.find(q => q.id === 'sleepQuality')!}
            value={bodyAndEnergy.sleepQuality}
            onChange={(v) => updateBodyAndEnergy('sleepQuality', v)}
            questionNumber={5}
          />
        </div>
      )}

      {/* Step 3: Cognitive Performance */}
      {step === 3 && (
        <div className="actions-grid">
          <SectionHeader 
            emoji="🎯" 
            title="Cognitive Performance" 
            subtitle="How has your mental clarity been?"
          />
          
          <RatingSelector
            question={WELLNESS_QUESTIONS.find(q => q.id === 'focusClarity')!}
            value={cognitivePerformance.focusClarity}
            onChange={(v) => updateCognitivePerformance('focusClarity', v)}
            questionNumber={6}
          />
        </div>
      )}

      {/* Step 4: Optional Questions */}
      {step === 4 && (
        <div className="actions-grid">
          <SectionHeader 
            emoji="📝" 
            title="Optional Questions" 
            subtitle="Share more if you'd like (all optional)"
          />
          
          <div className="action-card" style={{ cursor: 'default' }}>
            <div className="action-card-header">
              <span className="action-emoji">💭</span>
              <span className="action-duration">Q7</span>
            </div>
            <h3 className="action-title">What helped you feel calm or okay this week?</h3>
            <textarea
              className="journal-textarea"
              placeholder="e.g., Morning walks, talking to friends, music..."
              value={openEnded.calmHelpers}
              onChange={(e) => updateOpenEnded('calmHelpers', e.target.value)}
              rows={2}
            />
          </div>
          
          <div className="action-card" style={{ cursor: 'default' }}>
            <div className="action-card-header">
              <span className="action-emoji">✏️</span>
              <span className="action-duration">Q8</span>
            </div>
            <h3 className="action-title">One line to describe your week:</h3>
            <input
              type="text"
              className="journal-textarea"
              style={{ resize: 'none', minHeight: 'auto', padding: '12px' }}
              placeholder="e.g., Productive but tiring..."
              value={openEnded.weekDescription}
              onChange={(e) => updateOpenEnded('weekDescription', e.target.value)}
            />
          </div>

          <div className="action-card" style={{ cursor: 'default' }}>
            <div className="action-card-header">
              <span className="action-emoji">🌊</span>
              <span className="action-duration">Q9</span>
            </div>
            <h3 className="action-title">Pour your heart out (Mental Unloading):</h3>
            <p className="action-description">Anything else you want to share? Get it all out here.</p>
            <textarea
              className="journal-textarea journal-textarea-large"
              placeholder="Write freely... nobody but you (and the Wellness AI) will read this."
              value={openEnded.mentalUnloading}
              onChange={(e) => updateOpenEnded('mentalUnloading', e.target.value)}
              rows={4}
            />
          </div>
          
          <div className="action-card" style={{ cursor: 'default' }}>
            <div className="action-card-header">
              <span className="action-emoji">📚</span>
              <span className="action-duration">Q10</span>
            </div>
            <h3 className="action-title">Books or genres you enjoy (optional):</h3>
            <input
              type="text"
              className="journal-textarea"
              style={{ resize: 'none', minHeight: 'auto', padding: '12px' }}
              placeholder="e.g., Self-help, fiction, sci-fi..."
              value={openEnded.booksGenres}
              onChange={(e) => updateOpenEnded('booksGenres', e.target.value)}
            />
          </div>

          {/* Optional Health Inputs Toggle */}
          <div className="action-card" style={{ cursor: 'default' }}>
            <div className="action-card-header">
              <span className="action-emoji">🩺</span>
              <span className="action-duration">Optional</span>
            </div>
            <button
              type="button"
              className="mental-btn-secondary"
              onClick={() => setShowHealthInputs(!showHealthInputs)}
              style={{ width: '100%', marginBottom: showHealthInputs ? '16px' : '0' }}
            >
              {showHealthInputs ? '▼ Hide' : '▶ Show'} Health Lab Values
            </button>

            {showHealthInputs && (
              <>
                <p className="action-description" style={{ marginTop: '12px' }}>
                  📋 If you have recent lab results, you can optionally share them for more personalized insights.
                </p>
              
                <div className="situations-grid" style={{ gridTemplateColumns: 'repeat(2, 1fr)' }}>
                  <div className="situation-card" style={{ padding: '12px', cursor: 'default' }}>
                    <span className="situation-label" style={{ fontSize: '11px' }}>Vitamin B12 (pg/mL)</span>
                    <input
                      type="number"
                      className="journal-textarea"
                      style={{ resize: 'none', minHeight: 'auto', padding: '8px', marginTop: '8px', textAlign: 'center' }}
                      placeholder="e.g., 500"
                      value={healthInputs.vitaminB12 ?? ''}
                      onChange={(e) => updateHealthInputs('vitaminB12', e.target.value)}
                    />
                  </div>
                
                  <div className="situation-card" style={{ padding: '12px', cursor: 'default' }}>
                    <span className="situation-label" style={{ fontSize: '11px' }}>Vitamin D (ng/mL)</span>
                    <input
                      type="number"
                      className="journal-textarea"
                      style={{ resize: 'none', minHeight: 'auto', padding: '8px', marginTop: '8px', textAlign: 'center' }}
                      placeholder="e.g., 40"
                      value={healthInputs.vitaminD ?? ''}
                      onChange={(e) => updateHealthInputs('vitaminD', e.target.value)}
                    />
                  </div>
                
                  <div className="situation-card" style={{ padding: '12px', cursor: 'default' }}>
                    <span className="situation-label" style={{ fontSize: '11px' }}>Ferritin (ng/mL)</span>
                    <input
                      type="number"
                      className="journal-textarea"
                      style={{ resize: 'none', minHeight: 'auto', padding: '8px', marginTop: '8px', textAlign: 'center' }}
                      placeholder="e.g., 100"
                      value={healthInputs.ferritin ?? ''}
                      onChange={(e) => updateHealthInputs('ferritin', e.target.value)}
                    />
                  </div>
                
                  <div className="situation-card" style={{ padding: '12px', cursor: 'default' }}>
                    <span className="situation-label" style={{ fontSize: '11px' }}>TSH (mIU/L)</span>
                    <input
                      type="number"
                      step="0.01"
                      className="journal-textarea"
                      style={{ resize: 'none', minHeight: 'auto', padding: '8px', marginTop: '8px', textAlign: 'center' }}
                      placeholder="e.g., 2.5"
                      value={healthInputs.tsh ?? ''}
                      onChange={(e) => updateHealthInputs('tsh', e.target.value)}
                    />
                  </div>
                
                  <div className="situation-card" style={{ padding: '12px', cursor: 'default', gridColumn: 'span 2' }}>
                    <span className="situation-label" style={{ fontSize: '11px' }}>CRP (mg/L)</span>
                    <input
                      type="number"
                      step="0.1"
                      className="journal-textarea"
                      style={{ resize: 'none', minHeight: 'auto', padding: '8px', marginTop: '8px', textAlign: 'center' }}
                      placeholder="e.g., 1.0"
                      value={healthInputs.crp ?? ''}
                      onChange={(e) => updateHealthInputs('crp', e.target.value)}
                    />
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Navigation Buttons */}
      <div className="breathing-buttons" style={{ marginTop: '24px', marginBottom: '16px' }}>
        {error && <p className="wellness-error">{error}</p>}
        <button 
          className="mental-btn-primary"
          onClick={handleNext}
          disabled={!canProceed() || isSubmitting}
        >
          {isSubmitting ? 'Processing...' : (step === totalSteps ? '✨ See My Insights' : 'Continue →')}
        </button>
      </div>

      <p className="mental-hint">
        🔒 Your responses stay private on your device
      </p>
    </div>
  );
}

export default WellnessCheckInComponent;
