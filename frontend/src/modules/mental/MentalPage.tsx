/**
 * ==============================================================================
 * MENTAL HEALTH PAGE - WELLNESS HUB
 * ==============================================================================
 * 
 * This page provides two main features:
 * 
 * 1. ACTION GUIDANCE SYSTEM
 *    - User selects how they're feeling (situation)
 *    - System shows relevant actions/exercises
 *    - User can do the exercise right here (timers, instructions)
 * 
 * 2. WEEKLY WELLNESS CHECK-IN
 *    - Self-assessment questionnaire (Core Mental State, Body & Energy, Cognitive)
 *    - Optional open-ended questions
 *    - Optional health lab inputs
 *    - Personalized insights and recommendations
 * 
 * DISCLAIMER: Not a replacement for professional mental health care.
 * ==============================================================================
 */

import { useState, useEffect, useRef } from 'react';
import WellnessCheckInComponent from './WellnessCheckIn';
import '../../App.css';

// ----- TYPES -----
interface Situation {
  id: string;
  emoji: string;
  label: string;
  description: string;
}

interface Action {
  id: string;
  emoji: string;
  title: string;
  duration: string;
  description: string;
  type: 'breathing' | 'grounding' | 'movement' | 'journaling' | 'mindfulness';
  steps?: string[];
  breathPattern?: { inhale: number; hold: number; exhale: number };
  journalPrompts?: string[];
}

// ----- DATA -----
const SITUATIONS: Situation[] = [
  {
    id: 'stressed',
    emoji: '😰',
    label: 'Stressed',
    description: 'Feeling overwhelmed or tense',
  },
  {
    id: 'anxious',
    emoji: '😟',
    label: 'Anxious',
    description: 'Worried or on edge',
  },
  {
    id: 'low-energy',
    emoji: '😔',
    label: 'Low Energy',
    description: 'Tired or unmotivated',
  },
  {
    id: 'unfocused',
    emoji: '🤯',
    label: 'Scattered',
    description: "Can't focus or concentrate",
  },
  {
    id: 'need-reset',
    emoji: '🔄',
    label: 'Need Reset',
    description: 'Just need a quick break',
  },
];

const ACTIONS: Record<string, Action[]> = {
  stressed: [
    {
      id: 'box-breathing',
      emoji: '🫁',
      title: 'Box Breathing',
      duration: '2 min',
      description: 'A calming technique used by Navy SEALs to reduce stress',
      type: 'breathing',
      breathPattern: { inhale: 4, hold: 4, exhale: 4 },
    },
    {
      id: 'body-scan',
      emoji: '🧘',
      title: 'Quick Body Scan',
      duration: '3 min',
      description: 'Release tension you might be holding',
      type: 'mindfulness',
      steps: [
        'Close your eyes and take a deep breath',
        'Notice your forehead and jaw - let them relax',
        'Drop your shoulders away from your ears',
        'Unclench your hands, let fingers go soft',
        'Feel your feet on the ground',
        'Take three slow breaths',
      ],
    },
    {
      id: 'stress-journal',
      emoji: '📝',
      title: 'Brain Dump',
      duration: '5 min',
      description: 'Get the chaos out of your head onto paper',
      type: 'journaling',
      journalPrompts: [
        "What's taking up the most mental space right now?",
        "What's ONE thing I can do about it today?",
        "What's outside my control that I need to let go of?",
      ],
    },
  ],
  anxious: [
    {
      id: 'grounding-54321',
      emoji: '🌳',
      title: '5-4-3-2-1 Grounding',
      duration: '3 min',
      description: 'Anchor yourself to the present moment',
      type: 'grounding',
      steps: [
        '5 things you can SEE (look around slowly)',
        '4 things you can TOUCH (feel textures)',
        '3 things you can HEAR (listen carefully)',
        '2 things you can SMELL (or imagine)',
        '1 thing you can TASTE (or sip water)',
      ],
    },
    {
      id: '478-breathing',
      emoji: '🌊',
      title: '4-7-8 Calm Breathing',
      duration: '3 min',
      description: "A natural tranquilizer for your nervous system",
      type: 'breathing',
      breathPattern: { inhale: 4, hold: 7, exhale: 8 },
    },
    {
      id: 'anxiety-reframe',
      emoji: '💭',
      title: 'Thought Check',
      duration: '5 min',
      description: 'Challenge anxious thoughts with reality',
      type: 'journaling',
      journalPrompts: [
        "What am I worried about specifically?",
        "What's the actual evidence for this worry?",
        "What would I tell a friend in this situation?",
        "What's the most likely (realistic) outcome?",
      ],
    },
  ],
  'low-energy': [
    {
      id: 'energizing-breath',
      emoji: '⚡',
      title: 'Energizing Breath',
      duration: '1 min',
      description: 'Quick breathing to boost alertness',
      type: 'breathing',
      breathPattern: { inhale: 2, hold: 0, exhale: 2 },
    },
    {
      id: 'micro-movement',
      emoji: '🚶',
      title: 'Micro Movement',
      duration: '2 min',
      description: 'Get your blood flowing without leaving your spot',
      type: 'movement',
      steps: [
        'Stand up and stretch arms overhead',
        'Roll your shoulders back 5 times',
        'March in place for 30 seconds',
        'Do 5 gentle squats or knee lifts',
        'Shake out your hands and arms',
        'Take 3 deep breaths',
      ],
    },
    {
      id: 'motivation-prompt',
      emoji: '🎯',
      title: 'Motivation Finder',
      duration: '3 min',
      description: 'Reconnect with your why',
      type: 'journaling',
      journalPrompts: [
        "What's ONE small win I can get today?",
        "What made me feel accomplished recently?",
        "Who am I doing this for?",
      ],
    },
  ],
  unfocused: [
    {
      id: 'focus-reset',
      emoji: '🎯',
      title: 'Focus Reset',
      duration: '2 min',
      description: 'Clear mental clutter and set intention',
      type: 'mindfulness',
      steps: [
        'Close everything except what you need',
        'Take 5 slow, deep breaths',
        'Say out loud: "For the next 25 minutes, I will focus on [ONE thing]"',
        'Set a timer and begin',
        "When distracted, take one breath and return",
      ],
    },
    {
      id: 'eye-focus',
      emoji: '👁️',
      title: 'Eye Reset',
      duration: '1 min',
      description: 'Rest your eyes and reset attention',
      type: 'movement',
      steps: [
        'Look away from screen',
        'Focus on something 20+ feet away for 20 seconds',
        'Close eyes and breathe slowly',
        'Gently massage temples',
        'Open eyes, blink rapidly 10 times',
        'Return to work refreshed',
      ],
    },
  ],
  'need-reset': [
    {
      id: 'quick-breath',
      emoji: '🌬️',
      title: 'Quick Breath Break',
      duration: '1 min',
      description: 'Simple reset in 60 seconds',
      type: 'breathing',
      breathPattern: { inhale: 4, hold: 4, exhale: 4 },
    },
    {
      id: 'gratitude-moment',
      emoji: '🙏',
      title: 'Gratitude Moment',
      duration: '2 min',
      description: 'Shift perspective with appreciation',
      type: 'journaling',
      journalPrompts: [
        "3 things I'm grateful for right now:",
        "1 person who made my life better recently:",
        "1 thing about myself I appreciate:",
      ],
    },
    {
      id: 'stretch-reset',
      emoji: '🙆',
      title: 'Desk Stretch',
      duration: '2 min',
      description: 'Physical reset without leaving your desk',
      type: 'movement',
      steps: [
        'Interlace fingers, stretch arms up',
        'Tilt head left, then right (hold 10 sec each)',
        'Roll shoulders forward, then back',
        'Twist torso left, then right',
        'Stand up, touch toes (or knees)',
        'Shake everything out',
      ],
    },
  ],
};

// ----- BREATHING TIMER COMPONENT -----
function BreathingExercise({ 
  pattern, 
  onComplete 
}: { 
  pattern: { inhale: number; hold: number; exhale: number };
  onComplete: () => void;
}) {
  const [phase, setPhase] = useState<'ready' | 'inhale' | 'hold' | 'exhale' | 'complete'>('ready');
  const [counter, setCounter] = useState(3);
  const [cycles, setCycles] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const totalCycles = 4; // 4 breath cycles

  useEffect(() => {
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, []);

  const startExercise = () => {
    setIsRunning(true);
    setPhase('ready');
    setCounter(3);
    
    // Countdown before starting
    intervalRef.current = setInterval(() => {
      setCounter(prev => {
        if (prev <= 1) {
          clearInterval(intervalRef.current!);
          startBreathingCycle();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const startBreathingCycle = () => {
    setPhase('inhale');
    setCounter(pattern.inhale);
    
    intervalRef.current = setInterval(() => {
      setCounter(prev => {
        if (prev <= 1) {
          // Move to next phase
          setPhase(currentPhase => {
            if (currentPhase === 'inhale') {
              if (pattern.hold > 0) {
                setCounter(pattern.hold);
                return 'hold';
              } else {
                setCounter(pattern.exhale);
                return 'exhale';
              }
            } else if (currentPhase === 'hold') {
              setCounter(pattern.exhale);
              return 'exhale';
            } else if (currentPhase === 'exhale') {
              setCycles(c => {
                const newCycles = c + 1;
                if (newCycles >= totalCycles) {
                  clearInterval(intervalRef.current!);
                  setIsRunning(false);
                  return newCycles;
                }
                setCounter(pattern.inhale);
                return newCycles;
              });
              return 'inhale';
            }
            return currentPhase;
          });
          return prev;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const stopExercise = () => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    setIsRunning(false);
    setPhase('ready');
    setCycles(0);
    setCounter(3);
  };

  const getPhaseColor = () => {
    switch (phase) {
      case 'inhale': return '#4CAF50';
      case 'hold': return '#FF9800';
      case 'exhale': return '#2196F3';
      default: return '#9E9E9E';
    }
  };

  const getPhaseText = () => {
    switch (phase) {
      case 'ready': return 'Get Ready';
      case 'inhale': return 'Breathe In';
      case 'hold': return 'Hold';
      case 'exhale': return 'Breathe Out';
      case 'complete': return 'Complete!';
      default: return '';
    }
  };

  if (cycles >= totalCycles && !isRunning) {
    return (
      <div className="breathing-complete">
        <div className="breathing-circle" style={{ backgroundColor: '#4CAF50' }}>
          <span className="breathing-emoji">✨</span>
        </div>
        <p className="breathing-phase">Great job!</p>
        <p className="breathing-sub">You completed {totalCycles} breathing cycles</p>
        <div className="breathing-buttons">
          <button className="mental-btn-secondary" onClick={onComplete}>
            Done
          </button>
          <button className="mental-btn-primary" onClick={() => { setCycles(0); startExercise(); }}>
            Do Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="breathing-exercise">
      <div 
        className={`breathing-circle ${phase !== 'ready' ? 'breathing-active' : ''}`}
        style={{ 
          backgroundColor: getPhaseColor(),
          transform: phase === 'inhale' ? 'scale(1.3)' : phase === 'exhale' ? 'scale(0.9)' : 'scale(1)',
        }}
      >
        <span className="breathing-counter">{counter}</span>
      </div>
      
      <p className="breathing-phase">{getPhaseText()}</p>
      <p className="breathing-sub">Cycle {cycles + 1} of {totalCycles}</p>
      
      <div className="breathing-buttons">
        {!isRunning ? (
          <button className="mental-btn-primary" onClick={startExercise}>
            Start
          </button>
        ) : (
          <button className="mental-btn-secondary" onClick={stopExercise}>
            Stop
          </button>
        )}
      </div>
    </div>
  );
}

// ----- STEPS GUIDE COMPONENT -----
function StepsGuide({ 
  steps, 
  onComplete 
}: { 
  steps: string[];
  onComplete: () => void;
}) {
  const [currentStep, setCurrentStep] = useState(0);
  const [completed, setCompleted] = useState<boolean[]>(new Array(steps.length).fill(false));

  const markComplete = (index: number) => {
    const newCompleted = [...completed];
    newCompleted[index] = true;
    setCompleted(newCompleted);
    
    if (index < steps.length - 1) {
      setCurrentStep(index + 1);
    }
  };

  const allComplete = completed.every(Boolean);

  if (allComplete) {
    return (
      <div className="steps-complete">
        <div className="steps-complete-icon">🎉</div>
        <p>Well done! You completed all steps.</p>
        <button className="mental-btn-primary" onClick={onComplete}>
          Finish
        </button>
      </div>
    );
  }

  return (
    <div className="steps-guide">
      {steps.map((step, index) => (
        <div 
          key={index}
          className={`step-item ${completed[index] ? 'step-completed' : ''} ${currentStep === index ? 'step-current' : ''}`}
        >
          <div className="step-number">
            {completed[index] ? '✓' : index + 1}
          </div>
          <div className="step-content">
            <p>{step}</p>
            {currentStep === index && !completed[index] && (
              <button 
                className="step-done-btn"
                onClick={() => markComplete(index)}
              >
                Done
              </button>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

// ----- JOURNAL PROMPTS COMPONENT -----
function JournalPrompts({ 
  prompts, 
  onComplete 
}: { 
  prompts: string[];
  onComplete: () => void;
}) {
  const [answers, setAnswers] = useState<string[]>(new Array(prompts.length).fill(''));
  const [currentPrompt, setCurrentPrompt] = useState(0);

  const handleAnswer = (index: number, value: string) => {
    const newAnswers = [...answers];
    newAnswers[index] = value;
    setAnswers(newAnswers);
  };

  const isComplete = answers.every(a => a.trim().length > 0);

  return (
    <div className="journal-prompts">
      <div className="journal-tabs">
        {prompts.map((_, index) => (
          <button
            key={index}
            className={`journal-tab ${currentPrompt === index ? 'journal-tab-active' : ''} ${answers[index].trim() ? 'journal-tab-filled' : ''}`}
            onClick={() => setCurrentPrompt(index)}
          >
            {index + 1}
          </button>
        ))}
      </div>

      <div className="journal-prompt-card">
        <p className="journal-prompt-text">{prompts[currentPrompt]}</p>
        <textarea
          className="journal-textarea"
          placeholder="Write your thoughts..."
          value={answers[currentPrompt]}
          onChange={(e) => handleAnswer(currentPrompt, e.target.value)}
          rows={4}
        />
      </div>

      <div className="journal-nav">
        {currentPrompt < prompts.length - 1 ? (
          <button 
            className="mental-btn-primary"
            onClick={() => setCurrentPrompt(currentPrompt + 1)}
          >
            Next Prompt
          </button>
        ) : isComplete ? (
          <button className="mental-btn-primary" onClick={onComplete}>
            Complete
          </button>
        ) : (
          <p className="journal-hint">Fill in all prompts to complete</p>
        )}
      </div>

      <p className="journal-privacy">
        🔒 Your answers stay private on your device
      </p>
    </div>
  );
}

// ----- ACTION CARD COMPONENT -----
function ActionCard({ 
  action, 
  onStart 
}: { 
  action: Action;
  onStart: () => void;
}) {
  return (
    <div className="action-card" onClick={onStart}>
      <div className="action-card-header">
        <span className="action-emoji">{action.emoji}</span>
        <span className="action-duration">{action.duration}</span>
      </div>
      <h3 className="action-title">{action.title}</h3>
      <p className="action-description">{action.description}</p>
      <div className="action-type-badge">{action.type}</div>
    </div>
  );
}

// ----- ACTIVE EXERCISE VIEW -----
function ActiveExercise({ 
  action, 
  onBack,
  onComplete 
}: { 
  action: Action;
  onBack: () => void;
  onComplete: () => void;
}) {
  return (
    <div className="active-exercise">
      <button className="back-btn" onClick={onBack}>
        ← Back
      </button>

      <div className="exercise-header">
        <span className="exercise-emoji">{action.emoji}</span>
        <h2 className="exercise-title">{action.title}</h2>
        <p className="exercise-desc">{action.description}</p>
      </div>

      <div className="exercise-content">
        {action.type === 'breathing' && action.breathPattern && (
          <BreathingExercise 
            pattern={action.breathPattern} 
            onComplete={onComplete}
          />
        )}

        {(action.type === 'grounding' || action.type === 'mindfulness' || action.type === 'movement') && action.steps && (
          <StepsGuide 
            steps={action.steps} 
            onComplete={onComplete}
          />
        )}

        {action.type === 'journaling' && action.journalPrompts && (
          <JournalPrompts 
            prompts={action.journalPrompts} 
            onComplete={onComplete}
          />
        )}
      </div>
    </div>
  );
}

// ----- INTRODUCTION DIALOG -----
const MENTAL_WELLNESS_INTRO_KEY = 'mental-wellness-intro-acknowledged';

function hasAcknowledgedMentalWellnessIntro(): boolean {
  try {
    return window.localStorage.getItem(MENTAL_WELLNESS_INTRO_KEY) === 'true';
  } catch {
    return false;
  }
}

function MentalWellnessIntro({ onContinue }: { onContinue: () => void }) {
  const continueButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    continueButtonRef.current?.focus();

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  const keepFocusInDialog = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Tab') {
      event.preventDefault();
      continueButtonRef.current?.focus();
    }
  };

  return (
    <div className="mental-intro-overlay">
      <div
        className="mental-intro-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="mental-intro-title"
        aria-describedby="mental-intro-description"
        onKeyDown={keepFocusInDialog}
      >
        <div className="mental-intro-heading">
          <span className="mental-intro-icon" aria-hidden="true">🧘</span>
          <div>
            <p className="mental-intro-eyebrow">Before you begin</p>
            <h1 id="mental-intro-title">How Mental Wellness works</h1>
          </div>
        </div>

        <p id="mental-intro-description" className="mental-intro-description">
          Choose the kind of support that fits what you need right now. You can use either tool independently.
        </p>

        <div className="mental-intro-options">
          <div className="mental-intro-option">
            <span className="mental-intro-option-number">1</span>
            <div>
              <h2>Weekly Check-In</h2>
              <p>Answer a short wellness questionnaire and receive a summary with personalized self-care suggestions.</p>
            </div>
          </div>

          <div className="mental-intro-option">
            <span className="mental-intro-option-number">2</span>
            <div>
              <h2>Quick Relief</h2>
              <p>Select how you feel, then follow a guided breathing, grounding, movement, journaling, or mindfulness exercise.</p>
            </div>
          </div>
        </div>

        <div className="mental-intro-notice">
          <span aria-hidden="true">♥</span>
          <p>
            These tools support general wellbeing and do not diagnose or treat mental health conditions. If you are in immediate danger or crisis, contact local emergency services or a crisis hotline.
          </p>
        </div>

        <button
          ref={continueButtonRef}
          type="button"
          className="mental-intro-continue"
          onClick={onContinue}
        >
          I understand — continue
        </button>
      </div>
    </div>
  );
}

// ----- MAIN PAGE COMPONENT -----
function MentalPage() {
  const [view, setView] = useState<'menu' | 'checkin' | 'actions'>('menu');
  const [showIntro, setShowIntro] = useState(() => !hasAcknowledgedMentalWellnessIntro());
  const [selectedSituation, setSelectedSituation] = useState<string | null>(null);
  const [activeAction, setActiveAction] = useState<Action | null>(null);
  const [completedActions, setCompletedActions] = useState<string[]>([]);

  const handleIntroContinue = () => {
    try {
      window.localStorage.setItem(MENTAL_WELLNESS_INTRO_KEY, 'true');
    } catch {
      // The user can still continue when browser storage is unavailable.
    }
    setShowIntro(false);
  };

  const handleComplete = () => {
    if (activeAction) {
      setCompletedActions(prev => [...prev, activeAction.id]);
      setActiveAction(null);
    }
  };

  const handleBackToMenu = () => {
    setView('menu');
    setSelectedSituation(null);
    setActiveAction(null);
  };

  // Wellness Check-In view
  if (view === 'checkin') {
    return (
      <div className="mental-page">
        <WellnessCheckInComponent onBack={handleBackToMenu} />
      </div>
    );
  }

  // Active exercise view
  if (activeAction) {
    return (
      <div className="mental-page">
        <ActiveExercise 
          action={activeAction} 
          onBack={() => setActiveAction(null)}
          onComplete={handleComplete}
        />
      </div>
    );
  }

  // Actions view (after selecting situation)
  if (selectedSituation) {
    const actions = ACTIONS[selectedSituation] || [];
    const situation = SITUATIONS.find(s => s.id === selectedSituation);

    return (
      <div className="mental-page">
        <button className="back-btn" onClick={() => setSelectedSituation(null)}>
          ← Change feeling
        </button>

        <div className="mental-header">
          <span className="situation-badge">
            {situation?.emoji} {situation?.label}
          </span>
          <h2 className="mental-subtitle">Here's what might help:</h2>
        </div>

        <div className="actions-grid">
          {actions.map(action => (
            <div key={action.id} className="action-wrapper">
              <ActionCard 
                action={action} 
                onStart={() => setActiveAction(action)}
              />
              {completedActions.includes(action.id) && (
                <div className="completed-badge">✓ Done</div>
              )}
            </div>
          ))}
        </div>

        <p className="mental-disclaimer">
          These exercises are for general wellness. They're not a replacement for professional mental health support.
        </p>
      </div>
    );
  }

  // Actions situation selection view
  if (view === 'actions') {
    return (
      <div className="mental-page">
        <button className="back-btn" onClick={handleBackToMenu}>
          ← Back to Menu
        </button>

        <div className="mental-header">
          <span className="page-icon-large">🧘</span>
          <h1 className="mental-title">Quick Relief</h1>
          <p className="mental-subtitle">How are you feeling right now?</p>
        </div>

        <div className="situations-grid">
          {SITUATIONS.map(situation => (
            <button
              key={situation.id}
              className="situation-card"
              onClick={() => setSelectedSituation(situation.id)}
            >
              <span className="situation-emoji">{situation.emoji}</span>
              <span className="situation-label">{situation.label}</span>
              <span className="situation-desc">{situation.description}</span>
            </button>
          ))}
        </div>

        <p className="mental-hint">
          Tap how you're feeling to see helpful actions
        </p>
      </div>
    );
  }

  // Main Menu view
  return (
    <div className="mental-page">
      {showIntro && <MentalWellnessIntro onContinue={handleIntroContinue} />}

      <div className="mental-header">
        <button
          type="button"
          className="mental-how-it-works-btn"
          onClick={() => setShowIntro(true)}
          aria-label="Open an explanation of how Mental Wellness works"
        >
          <span aria-hidden="true">?</span> How it works
        </button>
        <span className="page-icon-large">🧘</span>
        <h1 className="mental-title">Mental Wellness</h1>
        <p className="mental-subtitle">Take care of your mind</p>
      </div>

      <div className="mental-menu">
        {/* Weekly Check-In Card */}
        <button
          className="mental-menu-card mental-menu-checkin"
          onClick={() => setView('checkin')}
        >
          <div className="mental-menu-icon">📊</div>
          <div className="mental-menu-content">
            <h3 className="mental-menu-title">Weekly Check-In</h3>
            <p className="mental-menu-desc">
              Quick wellness assessment with personalized insights
            </p>
            <span className="mental-menu-badge">~3 min</span>
          </div>
        </button>

        {/* Quick Relief Card */}
        <button
          className="mental-menu-card mental-menu-actions"
          onClick={() => setView('actions')}
        >
          <div className="mental-menu-icon">🌟</div>
          <div className="mental-menu-content">
            <h3 className="mental-menu-title">Quick Relief</h3>
            <p className="mental-menu-desc">
              Breathing, grounding, and mindfulness exercises
            </p>
            <span className="mental-menu-badge">Instant help</span>
          </div>
        </button>
      </div>

      <p className="mental-disclaimer">
        These tools support general wellness. They're not a replacement for professional mental health care.
      </p>
    </div>
  );
}

export default MentalPage;
