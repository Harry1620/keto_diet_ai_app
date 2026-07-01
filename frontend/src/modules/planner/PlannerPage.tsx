/**
 * ==============================================================================
 * MEAL PLANNER PAGE
 * ==============================================================================
 * 
 * Main UI for the Meal Planner feature.
 * This is the CORE feature of the app - the only fully implemented module.
 * 
 * WHAT THIS PAGE DOES:
 * 1. Allows users to upload blood reports (PDF)
 * 2. Lets users select health goals and food preferences
 * 3. Generates personalized 7-day meal plans
 * 4. Provides PDF download of the meal plan
 * 
 * ARCHITECTURE:
 * - UI logic is in this file
 * - API calls are in ./api.ts
 * - Types are in ./types.ts
 * - Styles are in shared App.css
 * 
 * ==============================================================================
 */

import { useState, useMemo } from 'react';
import PageSkeleton from '../../components/PageSkeleton';
import {
  DAYS_OF_WEEK,
  getDefaultDayPreferences,
  HEALTH_GOAL_LABELS,
  isMealInfo,
  type DayPreferences,
  type HealthSummary,
  type LabResults,
  type WeeklyMealPlan,
} from './types';
import { analyzeReports, downloadMealPlan } from './api';
import '../../App.css';

/**
 * Display-friendly day names for the popup
 */
const DAY_DISPLAY_NAMES: Record<string, string> = {
  monday: 'Monday',
  tuesday: 'Tuesday',
  wednesday: 'Wednesday',
  thursday: 'Thursday',
  friday: 'Friday',
  saturday: 'Saturday',
  sunday: 'Sunday',
};

const LOADING_MESSAGES = [
  'Uploading & Parsing PDF...',
  'Extracting Blood Markers...',
  'Analyzing Insights...',
  'Generating Indian Keto Plan...',
  'Personalizing Recipes...',
  'Almost there...',
];

const MEAL_KEYS = ['breakfast', 'lunch', 'dinner'] as const;

const MEAL_PLAN_NOTIFICATION = {
  title: 'Meal Plan Ready',
  body: 'Your personalized 7-day keto plan has been created.',
};

function supportsBrowserNotifications(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window;
}

async function ensureNotificationPermission(): Promise<NotificationPermission | 'unsupported'> {
  if (!supportsBrowserNotifications()) {
    return 'unsupported';
  }

  if (Notification.permission === 'granted' || Notification.permission === 'denied') {
    return Notification.permission;
  }

  try {
    return await Notification.requestPermission();
  } catch {
    return 'default';
  }
}

function sendMealPlanReadyNotification(): void {
  if (!supportsBrowserNotifications() || Notification.permission !== 'granted') {
    return;
  }

  new Notification(MEAL_PLAN_NOTIFICATION.title, {
    body: MEAL_PLAN_NOTIFICATION.body,
    icon: '/vite.svg',
    tag: 'meal-plan-ready',
  });
}

function getErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return 'Something went wrong while analyzing. Please try again.';
}

function PlannerPage() {
  // ============================================
  // STATE
  // ============================================
  
  const [goal, setGoal] = useState(HEALTH_GOAL_LABELS.lose);
  const [foodPref, setFoodPref] = useState('Mostly vegetarian');
  const [files, setFiles] = useState<FileList | null>(null);
  
  // Results from analysis
  const [summary, setSummary] = useState<HealthSummary>([]);
  const [plan, setPlan] = useState<WeeklyMealPlan>([]);
  const [labResults, setLabResults] = useState<LabResults | null>(null);
  
  // Loading state for async operations
  const [loading, setLoading] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState('');
  
  // User preferences
  const [dayPreferences, setDayPreferences] = useState<DayPreferences>(
    getDefaultDayPreferences()
  );
  
  // UI state
  const [showDayPopup, setShowDayPopup] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [popupMessage, setPopupMessage] = useState<string | null>(null);

  const RING_RADIUS = 46;
  const RING_CIRC = 2 * Math.PI * RING_RADIUS;

  const macroTotals = useMemo(() => {
    if (!plan || plan.length === 0) {
      return { protein: 0, carbs: 0, fat: 0, total: 0 };
    }
    let protein = 0;
    let carbs = 0;
    let fat = 0;

    plan.forEach((day) => {
      MEAL_KEYS.forEach((mealKey) => {
        const meal = day[mealKey];
        if (isMealInfo(meal)) {
          protein += Number(meal.protein || 0);
          carbs += Number(meal.carbs || 0);
          fat += Number(meal.fat || 0);
        }
      });
    });

    const total = protein + carbs + fat;
    return { protein, carbs, fat, total };
  }, [plan]);

  const macroPercents = useMemo(() => {
    const { protein, carbs, fat, total } = macroTotals;
    if (!total) return { protein: 0, carbs: 0, fat: 0 };
    return {
      protein: Math.round((protein / total) * 100),
      carbs: Math.round((carbs / total) * 100),
      fat: Math.round((fat / total) * 100),
    };
  }, [macroTotals]);

  const glucoseStatus = useMemo(() => {
    const g = labResults?.glucose;
    if (g === null || g === undefined) return { label: 'No glucose data', tone: 'muted' };
    if (g >= 126) return { label: 'High blood sugar (diabetic range)', tone: 'critical' };
    if (g >= 100) return { label: 'Pre-diabetic range', tone: 'warning' };
    if (g < 70) return { label: 'Low blood sugar risk', tone: 'warning' };
    return { label: 'Normal fasting range', tone: 'safe' };
  }, [labResults]);

  const cholesterolStatus = useMemo(() => {
    const c = labResults?.cholesterol;
    if (c === null || c === undefined) return { label: 'No cholesterol data', tone: 'muted' };
    if (c > 200) return { label: 'Borderline/high cholesterol', tone: 'warning' };
    return { label: 'Cholesterol in healthy range', tone: 'safe' };
  }, [labResults]);

  const bpStatus = { label: 'No blood pressure data in this report', tone: 'muted' } as const;

  const hasLabData =
    labResults !== null &&
    [
      labResults.vitaminD,
      labResults.vitaminB12,
      labResults.protein,
      labResults.glucose,
      labResults.cholesterol,
    ].some((value) => value !== null);

  // ============================================
  // HANDLERS
  // ============================================

  /**
   * Handle the "Analyze" button click
   * Validates input and calls the API
   */
  const handleAnalyze = async () => {
    setSuccessMessage(null);
    setPopupMessage(null);

    // Validate: must have at least one file
    if (!files || files.length === 0) {
      setError('Please upload a PDF report first');
      return;
    }

    const notificationPermission = await ensureNotificationPermission();

    setLoading(true);
    setLoadingMessage('Uploading & Parsing PDF...');
    setError(null);
    setSummary([]);
    setPlan([]);
    setLabResults(null);

    let intervalId: ReturnType<typeof setInterval> | null = null;

    try {
      // Periodic updates make the wait feel shorter
      let msgIndex = 0;
      intervalId = setInterval(() => {
        if (msgIndex < LOADING_MESSAGES.length - 1) {
          msgIndex++;
          setLoadingMessage(LOADING_MESSAGES[msgIndex]);
        }
      }, 2500);

      const response = await analyzeReports(files, goal, foodPref, dayPreferences);

      if (!response || !response.plan) {
        throw new Error('The server returned an empty plan. Please try again with a clearer PDF.');
      }

      setSummary(response.summary ?? []);
      setPlan(response.plan ?? []);
      setLabResults(response.labResults ?? null);

      if (notificationPermission === 'granted') {
        sendMealPlanReadyNotification();
        setSuccessMessage('Meal plan created successfully. Browser notification sent.');
      } else if (notificationPermission === 'denied') {
        setSuccessMessage('Meal plan created successfully. Enable browser notifications to get alerts next time.');
      } else {
        setSuccessMessage('Meal plan created successfully.');
      }
    } catch (err: unknown) {
      // Show user-friendly error message
      const errorMsg = getErrorMessage(err);
      setError(errorMsg);
      setPopupMessage(errorMsg);
      setSuccessMessage(null);
      setSummary([]);
      setPlan([]);
      setLabResults(null);
      console.error('Analysis error:', err);
    } finally {
      if (intervalId) {
        clearInterval(intervalId);
      }
      setLoading(false);
      setLoadingMessage('');
    }
  };

  /**
   * Handle PDF download
   */
  const handleDownload = async () => {
    setError(null);
    try {
      await downloadMealPlan(goal, foodPref, dayPreferences, plan);
    } catch (err) {
      setError('Failed to download PDF. Please try again.');
      console.error('Download error:', err);
    }
  };

  /**
   * Handle food preference change
   * Shows day picker popup for non-veg option
   */
  const handleFoodPrefChange = (value: string) => {
    setFoodPref(value);
    if (value === 'Includes eggs / meat') {
      setShowDayPopup(true);
    }
  };

  // ============================================
  // RENDER
  // ============================================

  return (
    <div className="planner-page">
      {/* Header */}
      <div className="planner-header">
        <span className="page-icon">🥗</span>
        <h1 className="page-title">Meal Planner</h1>
        <p className="page-subtitle">
          Upload your blood report to get a personalized meal plan
        </p>
      </div>

      {/* Health Summary Results (Now above the form) */}
      {(summary.length > 0 || labResults) && (
        <div className="planner-card fade-in health-summary-card">
          <div className="summary-header">
            <span className="summary-badge">Analyzed Report</span>
            <h2 className="section-title">Health Graphics & Insights</h2>
          </div>

          {/* Graphical Lab Results */}
          {hasLabData && (
            <div className="lab-graphic-grid" style={{ 
              display: 'grid', 
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', 
              gap: '15px',
              marginBottom: '25px'
            }}>
              {labResults?.vitaminD !== null && (
                <div className="marker-gauge">
                  <div className="marker-info">
                    <span>Vitamin D (ng/mL)</span>
                    <span className={`marker-value ${labResults.vitaminD < 30 ? 'low' : 'optimal'}`}>
                      {labResults.vitaminD}
                    </span>
                  </div>
                  <div className="gauge-bar-bg">
                    <div 
                      className={`gauge-fill ${labResults.vitaminD < 20 ? 'critical' : labResults.vitaminD < 30 ? 'warning' : 'safe'}`}
                      style={{ width: `${Math.min((labResults.vitaminD / 100) * 100, 100)}%` }}
                    ></div>
                  </div>
                  <div className="gauge-labels">
                    <span>Deficient</span>
                    <span>Optimal (30-100)</span>
                    <span>High</span>
                  </div>
                </div>
              )}

              {labResults?.vitaminB12 !== null && (
                <div className="marker-gauge">
                  <div className="marker-info">
                    <span>Vitamin B12 (pg/mL)</span>
                    <span className={`marker-value ${labResults.vitaminB12 < 400 ? 'low' : 'optimal'}`}>
                      {labResults.vitaminB12}
                    </span>
                  </div>
                  <div className="gauge-bar-bg">
                    <div 
                      className={`gauge-fill ${labResults.vitaminB12 < 200 ? 'critical' : labResults.vitaminB12 < 400 ? 'warning' : 'safe'}`}
                      style={{ width: `${Math.min((labResults.vitaminB12 / 1000) * 100, 100)}%` }}
                    ></div>
                  </div>
                  <div className="gauge-labels">
                    <span>Low</span>
                    <span>Healthy (400-900)</span>
                    <span>High</span>
                  </div>
                </div>
              )}

              {/* Protein indicator */}
              {labResults?.protein !== null && (
                <div className="marker-gauge">
                  <div className="marker-info">
                    <span>Proteins</span>
                    <span className={`marker-value ${labResults.protein < 6 ? 'low' : 'optimal'}`}>
                      {labResults.protein} g/dL
                    </span>
                  </div>
                  <div className="gauge-bar-bg">
                    <div 
                      className={`gauge-fill ${labResults.protein < 6 ? 'warning' : 'safe'}`}
                      style={{ width: `${Math.min((labResults.protein / 10) * 100, 100)}%` }}
                    ></div>
                  </div>
                  <div className="gauge-labels">
                    <span>Low</span>
                    <span>Optimal (6-8.3)</span>
                    <span>High</span>
                  </div>
                </div>
              )}

              {/* Fats indicator (Cholesterol) */}
              {labResults?.cholesterol !== null && (
                <div className="marker-gauge">
                  <div className="marker-info">
                    <span>Cholesterol (Fats)</span>
                    <span className={`marker-value ${labResults.cholesterol > 200 ? 'low' : 'optimal'}`}>
                      {labResults.cholesterol} mg/dL
                    </span>
                  </div>
                  <div className="gauge-bar-bg">
                    <div 
                      className={`gauge-fill ${labResults.cholesterol > 200 ? 'warning' : 'safe'}`}
                      style={{ width: `${Math.min((labResults.cholesterol / 300) * 100, 100)}%` }}
                    ></div>
                  </div>
                  <div className="gauge-labels">
                    <span>Healthy (&lt;200)</span>
                    <span>Borderline</span>
                    <span>High</span>
                  </div>
                </div>
              )}

              {/* Carbs indicator (Glucose) */}
              {labResults?.glucose !== null && (
                <div className="marker-gauge">
                  <div className="marker-info">
                    <span>Blood Sugar (Carbs)</span>
                    <span className={`marker-value ${labResults.glucose > 100 ? 'low' : 'optimal'}`}>
                      {labResults.glucose} mg/dL
                    </span>
                  </div>
                  <div className="gauge-bar-bg">
                    <div 
                      className={`gauge-fill ${labResults.glucose > 100 ? 'critical' : 'safe'}`}
                      style={{ width: `${Math.min((labResults.glucose / 200) * 100, 100)}%` }}
                    ></div>
                  </div>
                  <div className="gauge-labels">
                    <span>Fasting (70-100)</span>
                    <span>Pre-diabetic</span>
                    <span>High</span>
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="summary-grid">
            {summary.map((item, index) => (
              <div key={index} className="summary-item">
                <div className="summary-icon">✨</div>
                <p className="summary-text">{item}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Main Form Card */}
      <div className="planner-card">
        {/* Goal Selection */}
        <div className="form-group">
          <label>Your goal</label>
          <select value={goal} onChange={(e) => setGoal(e.target.value)}>
            <option>{HEALTH_GOAL_LABELS.lose}</option>
            <option>{HEALTH_GOAL_LABELS.gain}</option>
            <option>{HEALTH_GOAL_LABELS.maintain}</option>
          </select>
        </div>

        {/* Food Preference Selection */}
        <div className="form-group">
          <label>Food preference</label>
          <select
            value={foodPref}
            onChange={(e) => handleFoodPrefChange(e.target.value)}
          >
            <option>Mostly vegetarian</option>
            <option>Includes eggs / meat</option>
          </select>
        </div>

        {/* File Upload */}
        <div className="form-group">
          <label>Upload lab report (PDF)</label>
          <input
            type="file"
            accept=".pdf"
            onChange={(e) => setFiles(e.target.files)}
          />
          <div className="form-hint">
            Blood report PDF: digital text or scanned PDF with OCR configured. Supported markers include Vitamin D, B12, blood sugar, cholesterol, or protein.
          </div>
        </div>

        {/* Submit Button */}
        <button
          className="primary-btn"
          onClick={handleAnalyze}
          disabled={loading}
        >
          {loading ? (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px' }}>
              <span className="spinner"></span>
              {loadingMessage}
            </div>
          ) : 'Analyze my reports'}
        </button>

        {loading && (
          <div className="planner-loading-preview fade-in">
            <PageSkeleton
              compact
              label={loadingMessage || 'Building your personalized meal plan'}
            />
          </div>
        )}

        {/* Error message */}
        {successMessage && (
          <div className="success-message fade-in">
            <span>✅</span>
            {successMessage}
          </div>
        )}

        {error && (
          <div className="error-message fade-in">
            <span>❌</span>
            {error}
          </div>
        )}
      </div>

      {/* Meal Plan Results */}
      {plan.length > 0 && (
        <div className="planner-card fade-in planner-plan-card">
          {/* Results Section */}
          {plan && (
            <div className="results-section" style={{ marginTop: '40px' }}>
              <h2 className="section-title">📅 Your Personalized Keto Plan</h2>

              <div className="health-risk-card">
                <div className="risk-card-header">
                  <div>
                    <p className="summary-badge" style={{ marginBottom: 8 }}>Health Risk Snapshot</p>
                    <h3 className="risk-title">Metabolic Signals</h3>
                    <p className="form-hint" style={{ margin: 0 }}>From your recent lab markers</p>
                  </div>
                   <div className="macro-ring">
                    <svg viewBox="0 0 120 120" className="macro-ring-svg">
                      <circle className="macro-ring-bg" cx="60" cy="60" r={RING_RADIUS} />
                      {macroTotals.total > 0 && (
                        <>
                          <circle
                            className="macro-ring-protein"
                            cx="60"
                            cy="60"
                            r={RING_RADIUS}
                            strokeDasharray={`${(macroPercents.protein / 100) * RING_CIRC} ${RING_CIRC}`}
                            strokeDashoffset={0}
                          />
                          <circle
                            className="macro-ring-fat"
                            cx="60"
                            cy="60"
                            r={RING_RADIUS}
                            strokeDasharray={`${(macroPercents.fat / 100) * RING_CIRC} ${RING_CIRC}`}
                            strokeDashoffset={-((macroPercents.protein / 100) * RING_CIRC)}
                          />
                          <circle
                            className="macro-ring-carbs"
                            cx="60"
                            cy="60"
                            r={RING_RADIUS}
                            strokeDasharray={`${(macroPercents.carbs / 100) * RING_CIRC} ${RING_CIRC}`}
                            strokeDashoffset={-(((macroPercents.protein + macroPercents.fat) / 100) * RING_CIRC)}
                          />
                        </>
                      )}
                      <text x="50%" y="52%" textAnchor="middle" className="macro-ring-number">{macroTotals.total ? '100%' : '--'}</text>
                      <text x="50%" y="62%" textAnchor="middle" className="macro-ring-label">Macros</text>
                    </svg>
                    <div className="macro-ring-legend">
                      <span className="legend-dot protein"></span>Protein {macroPercents.protein}%
                      <span className="legend-dot fat"></span>Fat {macroPercents.fat}%
                      <span className="legend-dot carbs"></span>Carbs {macroPercents.carbs}%
                    </div>
                  </div>
                </div>

                <div className="risk-grid">
                  <div className={`risk-chip ${glucoseStatus.tone}`}>
                    <div className="risk-label">Blood Sugar</div>
                    <div className="risk-value">{glucoseStatus.label}</div>
                    {labResults?.glucose !== null && labResults?.glucose !== undefined && (
                      <div className="risk-sub">Glucose: {labResults.glucose} mg/dL</div>
                    )}
                  </div>
                  <div className={`risk-chip ${bpStatus.tone}`}>
                    <div className="risk-label">Blood Pressure</div>
                    <div className="risk-value">{bpStatus.label}</div>
                  </div>
                  <div className={`risk-chip ${cholesterolStatus.tone}`}>
                    <div className="risk-label">Cholesterol</div>
                    <div className="risk-value">{cholesterolStatus.label}</div>
                    {labResults?.cholesterol !== null && labResults?.cholesterol !== undefined && (
                      <div className="risk-sub">Total cholesterol: {labResults.cholesterol} mg/dL</div>
                    )}
                  </div>
                </div>
              </div>

              <div className="macro-summary-card">
                <h3 style={{ margin: 0, color: '#333' }}>Daily Nutrition Targets</h3>
                <p className="form-hint" style={{ marginBottom: '15px' }}>Balanced for your health markers and {goal} goal</p>
                <div className="macro-ring-container">
                  <div className="macro-ring-item">
                    <span className="macro-ring-val macro-color-p">
                      {goal === HEALTH_GOAL_LABELS.gain ? '120g' : '90g'}
                    </span>
                    <span className="macro-ring-label">Proteins</span>
                  </div>
                  <div className="macro-ring-item">
                    <span className="macro-ring-val macro-color-c">
                      &lt; 25g
                    </span>
                    <span className="macro-ring-label">Carbs</span>
                  </div>
                  <div className="macro-ring-item">
                    <span className="macro-ring-val macro-color-f">
                      {goal === HEALTH_GOAL_LABELS.gain ? '150g' : '110g'}
                    </span>
                    <span className="macro-ring-label">Fats</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', marginBottom: '10px' }}>
            <h2 className="section-title" style={{ margin: 0 }}>🇮🇳 7-Day Indian Keto Menu</h2>
            <div className="macro-summary-pills" style={{ display: 'flex', gap: '10px' }}>
               <span className="macro-badge protein" style={{ padding: '8px 15px' }}>Protein Rich</span>
               <span className="macro-badge carbs" style={{ padding: '8px 15px' }}>Zero Grain</span>
            </div>
          </div>
          
          <p className="form-hint" style={{ marginBottom: '25px', fontSize: '15px' }}>
            Specially curated Indian recipes for <strong>{goal}</strong> based on your blood report markers.
          </p>

          <div className="plan-grid">
            {plan.map((day, index) => (
              <div key={index} className="plan-day-card">
                <div className="plan-accent"></div>
                <h4>{day.day}</h4>
                
                {[
                  { label: '🍳 Breakfast', info: day.breakfast },
                  { label: '🥗 Lunch', info: day.lunch },
                  { label: '🍲 Dinner', info: day.dinner }
                ].map((meal, mIdx) => {
                  // Safely handle both string and object data
                  const details = isMealInfo(meal.info) ? meal.info : null;
                  const name = details ? details.name : (typeof meal.info === 'string' ? meal.info : 'Loading...');
                  const p = details?.protein ?? null;
                  const c = details?.carbs ?? null;
                  const f = details?.fat ?? null;

                  return (
                    <div key={mIdx} className="meal-suggestion">
                      <p className="meal-name">{meal.label}: {name}</p>
                      {p !== null && (
                        <div className="macro-badges">
                          <span className="macro-badge protein">Protein: {p}g</span>
                          <span className="macro-badge carbs">Carbs: {c}g</span>
                          <span className="macro-badge fat">Fats: {f}g</span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>

          <button
            className="primary-btn"
            style={{ marginTop: '32px' }}
            onClick={handleDownload}
          >
            Download Full Guide (PDF)
          </button>
        </div>
      )}

      {/* Invalid report popup */}
      {popupMessage && (
        <div className="modal-overlay" onClick={() => setPopupMessage(null)}>
          <div className="modal-card" onClick={(event) => event.stopPropagation()}>
            <h3>Invalid Report</h3>
            <p>{popupMessage}</p>
            <div className="modal-actions">
              <button
                className="modal-btn modal-btn-primary"
                onClick={() => setPopupMessage(null)}
              >
                OK
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Day Picker Modal */}
      {showDayPopup && (
        <div className="modal-overlay" onClick={() => setShowDayPopup(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <h3>🍖 Select non-veg days</h3>
            <p className="form-hint">
              Choose which days to include meat/eggs
            </p>

            {DAYS_OF_WEEK.map((day) => (
              <div key={day} className="form-group">
                <label>{DAY_DISPLAY_NAMES[day]}</label>
                  <select
                    value={dayPreferences[day]}
                    onChange={(e) =>
                      setDayPreferences((prev) => ({
                        ...prev,
                        [day]: e.target.value as DayPreferences[typeof day],
                      }))
                    }
                  >
                  <option value="veg">🥬 Vegetarian</option>
                  <option value="mixed">🥗 Mixed</option>
                  <option value="nonveg">🍗 Non-vegetarian</option>
                </select>
              </div>
            ))}

            <div className="modal-actions">
              <button
                className="modal-btn modal-btn-primary"
                onClick={() => setShowDayPopup(false)}
              >
                ✓ Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default PlannerPage;
