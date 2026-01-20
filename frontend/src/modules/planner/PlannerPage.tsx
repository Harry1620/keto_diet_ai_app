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

import { useState } from 'react';
import { 
  DAYS_OF_WEEK, 
  getDefaultDayPreferences,
  HEALTH_GOAL_LABELS,
  type DayPreferences,
  type WeeklyMealPlan,
  type HealthSummary,
} from './types';
import { analyzeReports, downloadMealPlan, PlannerApiError } from './api';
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

function PlannerPage() {
  // ============================================
  // STATE
  // ============================================
  
  // File upload state
  const [files, setFiles] = useState<FileList | null>(null);
  
  // Results from analysis
  const [summary, setSummary] = useState<HealthSummary>([]);
  const [plan, setPlan] = useState<WeeklyMealPlan>([]);
  
  // Loading state for async operations
  const [loading, setLoading] = useState(false);
  
  // User preferences
  const [goal, setGoal] = useState('Lose weight');
  const [foodPref, setFoodPref] = useState('Mostly vegetarian');
  const [dayPreferences, setDayPreferences] = useState<DayPreferences>(
    getDefaultDayPreferences()
  );
  
  // UI state
  const [showDayPopup, setShowDayPopup] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // ============================================
  // HANDLERS
  // ============================================

  /**
   * Handle the "Analyze" button click
   * Validates input and calls the API
   */
  const handleAnalyze = async () => {
    // Validate: must have at least one file
    if (!files || files.length === 0) {
      setError('Please upload a PDF report first');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await analyzeReports(files, goal, foodPref, dayPreferences);
      setSummary(response.summary ?? []);
      setPlan(response.plan ?? []);
    } catch (err) {
      // Show user-friendly error message
      if (err instanceof PlannerApiError) {
        setError(err.message);
      } else {
        setError('Something went wrong while analyzing. Please try again.');
      }
      console.error('Analysis error:', err);
    } finally {
      setLoading(false);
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
            Routine blood tests only (Vitamin D, B12, sugar)
          </div>
        </div>

        {/* Submit Button */}
        <button
          className="primary-btn"
          onClick={handleAnalyze}
          disabled={loading}
        >
          {loading ? 'Analyzing...' : 'Analyze my reports'}
        </button>

        {/* Error message */}
        {error && (
          <div className="error-message fade-in">
            <span>❌</span>
            {error}
          </div>
        )}
      </div>

      {/* Health Summary Results */}
      {summary.length > 0 && (
        <div className="planner-card fade-in health-summary-card">
          <div className="summary-header">
            <span className="summary-badge">Analyzed</span>
            <h2 className="section-title">AI Health Insights</h2>
          </div>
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

      {/* Meal Plan Results */}
      {plan.length > 0 && (
        <div className="planner-card fade-in">
          <h2 className="section-title">Personalized 7-Day Indian Keto Plan</h2>
          <p className="form-hint" style={{ marginBottom: '20px' }}>
            Adjusted for your blood report needs (Protein, Fat, Carbs)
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
                ].map((meal, mIdx) => (
                  <div key={mIdx} className="meal-suggestion">
                    <p className="meal-name">{meal.label}: {meal.info.name}</p>
                    <div className="macro-badges">
                      <span className="macro-badge protein">P: {meal.info.protein}g</span>
                      <span className="macro-badge carbs">C: {meal.info.carbs}g</span>
                      <span className="macro-badge fat">F: {meal.info.fat}g</span>
                    </div>
                  </div>
                ))}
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
                    setDayPreferences({
                      ...dayPreferences,
                      [day]: e.target.value,
                    })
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
