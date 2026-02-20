/**
 * ==============================================================================
 * SPORTS / ATHLETE PAGE
 * ==============================================================================
 * 
 * PLACEHOLDER - NOT IMPLEMENTED
 * 
 * ==============================================================================
 */

import '../../App.css';
import { useMemo } from 'react';

const mockStats = {
  weeklyMinutes: 245,
  calories: 1850,
  sessions: 5,
  pr: '5K in 26:40',
};

const mockGoals = [
  { label: 'Cardio', target: 180, current: 120, unit: 'min', color: 'carbs' },
  { label: 'Strength', target: 4, current: 3, unit: 'sessions', color: 'protein' },
  { label: 'Mobility', target: 3, current: 2, unit: 'sessions', color: 'fat' },
];

const mockSessions = [
  { day: 'Mon', title: 'Pull + Core', detail: 'Rows, Pull-ups, Planks', intensity: 'High', duration: '55m' },
  { day: 'Tue', title: 'Zone 2 Run', detail: '45 min easy', intensity: 'Medium', duration: '45m' },
  { day: 'Thu', title: 'Lower Body', detail: 'Squats, RDL, Lunges', intensity: 'High', duration: '60m' },
  { day: 'Sat', title: 'Mobility + Walk', detail: 'Hips/Shoulders, 6k steps', intensity: 'Low', duration: '40m' },
];

const mockLeaderboard = [
  { name: 'Aditi', metric: 'Minutes', value: 310 },
  { name: 'Rohan', metric: 'Minutes', value: 280 },
  { name: 'You', metric: 'Minutes', value: 245 },
  { name: 'Neha', metric: 'Minutes', value: 210 },
];

function AthletePage() {
  const goalPercents = useMemo(() =>
    mockGoals.map((g) => ({
      ...g,
      percent: Math.min(100, Math.round((g.current / g.target) * 100)),
    })),
  []);

  return (
    <div className="planner-page" style={{ paddingTop: 12 }}>
      <div className="planner-header" style={{ marginBottom: 18 }}>
        <span className="page-icon">🏋️</span>
        <h1 className="page-title">Sports</h1>
        <p className="page-subtitle">Plan workouts, track volume, and stay consistent</p>
      </div>

      {/* Hero Highlights */}
      <div className="planner-card fade-in planner-plan-card" style={{ marginBottom: 18 }}>
        <div className="summary-header" style={{ alignItems: 'flex-start' }}>
          <div>
            <span className="summary-badge">Weekly Snapshot</span>
            <h2 className="section-title" style={{ marginBottom: 4 }}>Your Training Pulse</h2>
            <p className="form-hint" style={{ margin: 0 }}>Fresh metrics from the last 7 days</p>
          </div>
          <div className="macro-ring">
            <svg viewBox="0 0 120 120" className="macro-ring-svg">
              <circle className="macro-ring-bg" cx="60" cy="60" r={46} />
              <circle className="macro-ring-protein" cx="60" cy="60" r={46} strokeDasharray="180 289" />
              <circle className="macro-ring-fat" cx="60" cy="60" r={46} strokeDasharray="80 289" strokeDashoffset="-180" />
              <circle className="macro-ring-carbs" cx="60" cy="60" r={46} strokeDasharray="29 289" strokeDashoffset="-260" />
              <text x="50%" y="52%" textAnchor="middle" className="macro-ring-number">100%</text>
              <text x="50%" y="62%" textAnchor="middle" className="macro-ring-label">Volume</text>
            </svg>
            <div className="macro-ring-legend">
              <span className="legend-dot protein"></span>Strength
              <span className="legend-dot fat"></span>Cardio
              <span className="legend-dot carbs"></span>Mobility
            </div>
          </div>
        </div>

        <div className="risk-grid" style={{ marginTop: 10 }}>
          <div className="risk-chip safe">
            <div className="risk-label">Weekly Minutes</div>
            <div className="risk-value">{mockStats.weeklyMinutes} min</div>
          </div>
          <div className="risk-chip safe">
            <div className="risk-label">Calories Burned</div>
            <div className="risk-value">{mockStats.calories}</div>
          </div>
          <div className="risk-chip muted">
            <div className="risk-label">Sessions</div>
            <div className="risk-value">{mockStats.sessions} / wk</div>
          </div>
          <div className="risk-chip warning">
            <div className="risk-label">Recent PR</div>
            <div className="risk-value">{mockStats.pr}</div>
          </div>
        </div>
      </div>

      {/* Goals / Targets */}
      <div className="planner-card fade-in" style={{ marginBottom: 18 }}>
        <h3 className="section-title" style={{ marginBottom: 8 }}>Weekly Targets</h3>
        <p className="form-hint" style={{ marginTop: 0 }}>Stay on track with balanced training</p>
        <div className="plan-grid">
          {goalPercents.map((goal) => (
            <div key={goal.label} className="plan-day-card" style={{ minHeight: 120 }}>
              <div className="plan-accent" />
              <h4 style={{ marginBottom: 4 }}>{goal.label}</h4>
              <p className="form-hint" style={{ marginBottom: 12 }}>Target: {goal.target} {goal.unit}</p>
              <div className="macro-ring" style={{ gap: 4 }}>
                <svg viewBox="0 0 120 120" className="macro-ring-svg">
                  <circle className="macro-ring-bg" cx="60" cy="60" r={46} />
                  <circle
                    className={`macro-ring-${goal.color}`}
                    cx="60"
                    cy="60"
                    r={46}
                    strokeDasharray={`${(goal.percent / 100) * 289} 289`}
                  />
                  <text x="50%" y="52%" textAnchor="middle" className="macro-ring-number">{goal.percent}%</text>
                  <text x="50%" y="62%" textAnchor="middle" className="macro-ring-label">{goal.label}</text>
                </svg>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Sessions / Workouts */}
      <div className="planner-card fade-in" style={{ marginBottom: 18 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <h3 className="section-title" style={{ margin: 0 }}>This Week</h3>
          <span className="summary-badge">Planned sessions</span>
        </div>
        <div className="plan-grid" style={{ marginTop: 10 }}>
          {mockSessions.map((s) => (
            <div key={`${s.day}-${s.title}`} className="plan-day-card" style={{ minHeight: 120 }}>
              <div className="plan-accent" />
              <h4 style={{ marginBottom: 6 }}>{s.day} · {s.title}</h4>
              <p className="meal-name" style={{ marginBottom: 6 }}>{s.detail}</p>
              <div className="macro-badges" style={{ flexWrap: 'wrap', gap: 8 }}>
                <span className="macro-badge protein">{s.intensity}</span>
                <span className="macro-badge carbs">{s.duration}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Leaderboard */}
      <div className="planner-card fade-in" style={{ marginBottom: 18 }}>
        <h3 className="section-title" style={{ marginBottom: 8 }}>Crew Leaderboard</h3>
        <div className="plan-grid" style={{ gridTemplateColumns: '1fr', gap: 10 }}>
          {mockLeaderboard.map((p) => (
            <div key={p.name} className="plan-day-card" style={{ display: 'flex', alignItems: 'center', gap: 12, minHeight: 64, padding: 12 }}>
              <div className="plan-accent" />
              <div style={{
                width: 36,
                height: 36,
                borderRadius: '50%',
                background: 'var(--accent-gradient)',
                display: 'grid',
                placeItems: 'center',
                color: '#0f172a',
                fontWeight: 700,
              }}>
                {p.name.charAt(0)}
              </div>
              <div style={{ flex: 1 }}>
                <div className="meal-name" style={{ marginBottom: 4 }}>{p.name}</div>
                <div className="gauge-bar-bg" style={{ height: 6 }}>
                  <div className="gauge-fill safe" style={{ width: `${Math.min(100, (p.value / 320) * 100)}%` }}></div>
                </div>
              </div>
              <div className="risk-value" style={{ margin: 0 }}>{p.value}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Resources */}
      <div className="planner-card fade-in" style={{ marginBottom: 18 }}>
        <h3 className="section-title" style={{ marginBottom: 8 }}>Quick Resources</h3>
        <div className="plan-grid" style={{ marginTop: 10 }}>
          {[ 
            { title: 'Warm-up (8 min)', desc: 'Hips, ankles, shoulders' },
            { title: 'Post-lift mobility', desc: 'Thoracic + hips opener' },
            { title: 'Zone 2 guide', desc: 'Easy cardio heart-rate tips' },
            { title: 'Sleep checklist', desc: 'Evening wind-down routine' },
          ].map((r) => (
            <div key={r.title} className="plan-day-card" style={{ minHeight: 90 }}>
              <div className="plan-accent" />
              <h4 style={{ marginBottom: 4 }}>{r.title}</h4>
              <p className="form-hint" style={{ marginBottom: 0 }}>{r.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default AthletePage;
