import { useState } from "react";
import "./App.css";
import { analyzeReports, downloadMealPlan } from "./api";

const DAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

function App() {
  const [files, setFiles] = useState<FileList | null>(null);
  const [summary, setSummary] = useState<string[]>([]);
  const [plan, setPlan] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const [goal, setGoal] = useState("Lose weight");
  const [foodPref, setFoodPref] = useState("Mostly vegetarian");
  const [darkMode, setDarkMode] = useState(false);

  // ✅ Popup + per-day food control
  const [showDayPopup, setShowDayPopup] = useState(false);
  const [dayPreferences, setDayPreferences] = useState<Record<string, string>>(
    DAYS.reduce((acc, day) => {
      acc[day.toLowerCase()] = "veg";
      return acc;
    }, {} as Record<string, string>)
  );

  // ================= ANALYZE =================
  const handleAnalyze = async () => {
    if (!files || files.length === 0) return;

    setLoading(true);
    try {
      const res = await analyzeReports(
        files,
        goal,
        foodPref,
        dayPreferences // ✅ CRITICAL FIX
      );

      setSummary(res.summary || []);
      setPlan(res.plan || []);
    } catch (err) {
      alert("Failed to analyze report");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={`app-bg ${darkMode ? "theme-dark" : ""}`}>
      <div className="app-shell">

        {/* ================= HERO ================= */}
        <div className="hero fade-in">
          <div className="hero-top">
            <span className="hero-badge">AI-powered nutrition insight</span>
            <button
              className="theme-toggle"
              onClick={() => setDarkMode(!darkMode)}
            >
              {darkMode ? "🌙 Dark" : "☀️ Light"}
            </button>
          </div>

          <h1 className="hero-title">Gentle Health & Weight Journey</h1>
          <p className="hero-subtitle">
            Calm, science-backed guidance from your blood report
          </p>
        </div>

        {/* ================= FORM CARD ================= */}
        <div className="card slide-down">
          <div className="form-group">
            <label>Your goal</label>
            <select value={goal} onChange={(e) => setGoal(e.target.value)}>
              <option>Lose weight</option>
              <option>Gain weight</option>
              <option>Maintain weight</option>
            </select>
          </div>

          <div className="form-group">
            <label>Food preference</label>
            <select
              value={foodPref}
              onChange={(e) => {
                const value = e.target.value;
                setFoodPref(value);

                // ✅ Open popup ONLY for non-veg
                if (value === "Includes eggs / meat") {
                  setShowDayPopup(true);
                }
              }}
            >
              <option>Mostly vegetarian</option>
              <option>Includes eggs / meat</option>
            </select>
          </div>

          <div className="form-group">
            <label>Upload lab report (PDF)</label>
            <input
              type="file"
              accept=".pdf"
              onChange={(e) => setFiles(e.target.files)}
            />
            <div className="form-hint">
              Routine blood tests only (Vitamin D, B12, lipids, sugar)
            </div>
          </div>

          <button
            className="primary-btn pulse"
            onClick={handleAnalyze}
            disabled={loading}
          >
            {loading ? "Analyzing..." : "Analyze my reports"}
          </button>
        </div>

        {/* ================= SUMMARY ================= */}
        {summary.length > 0 && (
          <div className="card fade-in">
            <h2 className="section-title">Health Summary</h2>
            <ul>
              {summary.map((s, i) => (
                <li key={i}>🌈 {s}</li>
              ))}
            </ul>
          </div>
        )}

        {/* ================= MEAL PLAN ================= */}
        {plan.length > 0 && (
          <div className="card fade-in">
            <h2 className="section-title">7-Day Meal Plan</h2>

            <div className="plan-grid">
              {plan.map((day, i) => (
                <div key={i} className="plan-card hover-lift">
                  <div className="plan-accent"></div>
                  <h4>{day.day}</h4>
                  <p>🍳 Breakfast: {day.breakfast}</p>
                  <p>🥗 Lunch: {day.lunch}</p>
                  <p>🍲 Dinner: {day.dinner}</p>
                </div>
              ))}
            </div>

            <button
              className="primary-btn"
              style={{ marginTop: "24px" }}
              onClick={() =>
                downloadMealPlan(goal, foodPref, dayPreferences) // ✅ FIX
              }
            >
              Download Weekly Planner (PDF)
            </button>
          </div>
        )}

        <div className="footer">
          This tool supports wellness decisions — not medical advice.
        </div>
      </div>

      {/* ================= DAY CONTROL POPUP ================= */}
      {showDayPopup && (
        <div className="modal-overlay">
          <div className="modal-card">
            <h3>Select non-veg days</h3>
            <p className="form-hint">
              You’re in control — choose what feels right for you.
            </p>

            {DAYS.map((day) => (
              <div key={day} className="form-group">
                <label>{day}</label>
                <select
                  value={dayPreferences[day.toLowerCase()]}
                  onChange={(e) =>
                    setDayPreferences({
                      ...dayPreferences,
                      [day.toLowerCase()]: e.target.value,
                    })
                  }
                >
                  <option value="veg">Vegetarian</option>
                  <option value="mixed">Mixed</option>
                  <option value="nonveg">Non-vegetarian</option>
                </select>
              </div>
            ))}

            <button
              className="primary-btn"
              onClick={() => setShowDayPopup(false)}
            >
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
