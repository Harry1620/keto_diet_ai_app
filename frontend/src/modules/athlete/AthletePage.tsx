import '../../App.css';
import { useEffect, useMemo, useState } from 'react';
import {
  fetchLatestSportsScore,
  fetchSportsGoals,
  fetchSportsScoreHistory,
  fetchSportsStats,
  saveSportsGoals,
} from './api';
import PerformanceCheckIn from './PerformanceCheckIn';
import PerformanceDashboard from './PerformanceDashboard';
import type { SportsGoal, SportsStats, WeeklySportsScore } from './types';

const fallbackStats: SportsStats = {
  weeklyMinutes: 245,
  calories: 1850,
  sessions: 5,
  pr: '5K in 26:40',
};

const defaultGoals: SportsGoal[] = [
  { id: 'g1', title: 'Cardio minutes', target: 180, unit: 'min', current: 120 },
  { id: 'g2', title: 'Strength sessions', target: 4, unit: 'sessions', current: 2 },
  { id: 'g3', title: 'Mobility days', target: 3, unit: 'days', current: 1 },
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

type GoalEdit = {
  id: string;
  title: string;
  target: number;
  unit: string;
  current: number;
};

type SportsTab = 'goals' | 'performance';

function scoreColor(score: number): string {
  if (score >= 80) return 'var(--accent-neon)';
  if (score >= 60) return '#f59e0b';
  if (score >= 40) return '#f97316';
  return '#ef4444';
}

function AthletePage() {
  const [activeTab, setActiveTab] = useState<SportsTab>('goals');
  const [performanceMode, setPerformanceMode] = useState<'dashboard' | 'checkin'>('checkin');
  const [goals, setGoals] = useState<SportsGoal[]>([]);
  const [stats, setStats] = useState<SportsStats | null>(null);
  const [latestScore, setLatestScore] = useState<WeeklySportsScore | null>(null);
  const [scoreHistory, setScoreHistory] = useState<WeeklySportsScore[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const [remoteGoals, remoteStats, latest, history] = await Promise.all([
          fetchSportsGoals(),
          fetchSportsStats().catch(() => fallbackStats),
          fetchLatestSportsScore(),
          fetchSportsScoreHistory(4),
        ]);

        setGoals(remoteGoals && remoteGoals.length ? remoteGoals : defaultGoals);
        setStats(remoteStats || fallbackStats);
        const score = latest.success && latest.score ? latest.score : null;
        setLatestScore(score);
        setScoreHistory(history.history || []);
        setPerformanceMode(score ? 'dashboard' : 'checkin');
        setError(null);
      } catch {
        setError('Unable to load sports data. Showing defaults.');
        setGoals(defaultGoals);
        setStats(fallbackStats);
        setScoreHistory([]);
        setPerformanceMode('checkin');
      } finally {
        setLoading(false);
      }
    };

    load();
  }, []);

  const goalPercents = useMemo(
    () => goals.map((g) => ({ ...g, percent: g.target > 0 ? Math.min(100, Math.round((g.current / g.target) * 100)) : 0 })),
    [goals],
  );

  useEffect(() => {
    if (goals.length === 0) return;
    saveSportsGoals(goals).catch(() => {
      // Keep local optimistic UI even if save fails.
    });
  }, [goals]);

  const onLogProgress = (id: string) => {
    setGoals((prev) => prev.map((g) => (g.id === id ? { ...g, current: Math.min(g.target, g.current + 1) } : g)));
  };

  const onResetGoal = (id: string) => {
    setGoals((prev) => prev.map((g) => (g.id === id ? { ...g, current: 0 } : g)));
  };

  const onChangeGoal = (id: string, field: keyof GoalEdit, value: string) => {
    setGoals((prev) => prev.map((g) => {
      if (g.id !== id) return g;
      if (field === 'title' || field === 'unit') return { ...g, [field]: value } as GoalEdit;
      const numeric = Number(value) || 0;
      return { ...g, [field]: numeric } as GoalEdit;
    }));
  };

  const onAddGoal = () => {
    const newGoal: SportsGoal = {
      id: `g-${Date.now()}`,
      title: 'New goal',
      target: 1,
      unit: 'units',
      current: 0,
    };
    setGoals((prev) => [...prev, newGoal]);
  };

  const displayStats = stats || fallbackStats;

  if (loading) {
    return (
      <div className="planner-page" style={{ paddingTop: 12 }}>
        <div className="planner-card fade-in" style={{ marginBottom: 18 }}>
          <h3 className="section-title" style={{ margin: 0 }}>Loading sports data...</h3>
          <p className="form-hint" style={{ marginTop: 6 }}>Fetching your latest goals and readiness snapshot.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="planner-page" style={{ paddingTop: 12 }}>
      {error && (
        <div className="planner-card warning" style={{ marginBottom: 12 }}>
          <div className="risk-label" style={{ marginBottom: 4 }}>Heads up</div>
          <div className="risk-value" style={{ margin: 0 }}>{error}</div>
        </div>
      )}

      <div className="planner-header" style={{ marginBottom: 12 }}>
        <span className="page-icon">SPORTS LAB</span>
        <h1 className="page-title">Sports Intelligence</h1>
        <p className="page-subtitle">Track goals on one side, run performance calibration on the other.</p>
      </div>

      <div className="sports-tabs" role="tablist" aria-label="Sports module tabs">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'goals'}
          className={activeTab === 'goals' ? 'is-active' : ''}
          onClick={() => setActiveTab('goals')}
        >
          Goals & Sessions
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'performance'}
          className={activeTab === 'performance' ? 'is-active' : ''}
          onClick={() => setActiveTab('performance')}
        >
          Performance Check-In
        </button>
      </div>

      {latestScore && (
        <div className="sports-mini-score fade-in">
          <p>Latest readiness snapshot</p>
          <strong style={{ color: scoreColor(latestScore.readinessScore) }}>{latestScore.readinessScore}</strong>
          <span>{latestScore.momentumStatus.toUpperCase()} momentum</span>
        </div>
      )}

      {activeTab === 'performance' ? (
        performanceMode === 'dashboard' && latestScore ? (
          <PerformanceDashboard
            latestScore={latestScore}
            history={scoreHistory}
            onRunCheckIn={() => setPerformanceMode('checkin')}
          />
        ) : (
          <PerformanceCheckIn
            onScoreSaved={(score) => {
              setLatestScore(score);
              setScoreHistory((prev) => {
                const deduped = prev.filter((item) => item.weekStart !== score.weekStart);
                return [...deduped, score].sort((a, b) => a.weekStart.localeCompare(b.weekStart)).slice(-4);
              });
              setPerformanceMode('dashboard');
            }}
          />
        )
      ) : (
        <>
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
                  <circle className="macro-ring-protein" cx="60" cy="60" r={46} strokeDasharray={`${Math.min(289, (displayStats.sessions / 8) * 289)} 289`} />
                  <circle className="macro-ring-fat" cx="60" cy="60" r={46} strokeDasharray={`${Math.min(289, (displayStats.weeklyMinutes / 360) * 289)} 289`} strokeDashoffset="-180" />
                  <circle className="macro-ring-carbs" cx="60" cy="60" r={46} strokeDasharray={`${Math.min(289, (displayStats.calories / 2800) * 289)} 289`} strokeDashoffset="-260" />
                  <text x="50%" y="52%" textAnchor="middle" className="macro-ring-number">{Math.min(100, Math.round((displayStats.weeklyMinutes / 360) * 100))}%</text>
                  <text x="50%" y="62%" textAnchor="middle" className="macro-ring-label">Weekly Volume</text>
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
                <div className="risk-value">{displayStats.weeklyMinutes} min</div>
              </div>
              <div className="risk-chip safe">
                <div className="risk-label">Calories Burned</div>
                <div className="risk-value">{displayStats.calories}</div>
              </div>
              <div className="risk-chip muted">
                <div className="risk-label">Sessions</div>
                <div className="risk-value">{displayStats.sessions} / wk</div>
              </div>
              <div className="risk-chip warning">
                <div className="risk-label">Recent PR</div>
                <div className="risk-value">{displayStats.pr}</div>
              </div>
            </div>
          </div>

          <div className="planner-card fade-in" style={{ marginBottom: 18 }}>
            <h3 className="section-title" style={{ marginBottom: 8 }}>Weekly Targets</h3>
            <p className="form-hint" style={{ marginTop: 0 }}>Log progress and stay on track</p>
            <div className="plan-grid">
              {goalPercents.map((goal) => (
                <div key={goal.id} className="plan-day-card" style={{ minHeight: 180 }}>
                  <div className="plan-accent" />
                  <div style={{ display: 'flex', gap: 8, flexDirection: 'column', marginBottom: 6 }}>
                    <input
                      className="inline-input"
                      value={goal.title}
                      onChange={(e) => onChangeGoal(goal.id, 'title', e.target.value)}
                      aria-label="Goal title"
                    />
                    <div style={{ display: 'flex', gap: 8 }}>
                      <input
                        className="inline-input"
                        style={{ maxWidth: 90 }}
                        type="number"
                        value={goal.target}
                        onChange={(e) => onChangeGoal(goal.id, 'target', e.target.value)}
                        aria-label="Goal target"
                      />
                      <input
                        className="inline-input"
                        style={{ maxWidth: 90 }}
                        value={goal.unit}
                        onChange={(e) => onChangeGoal(goal.id, 'unit', e.target.value)}
                        aria-label="Goal unit"
                      />
                    </div>
                  </div>
                  <div className="macro-ring" style={{ gap: 6 }}>
                    <svg viewBox="0 0 120 120" className="macro-ring-svg">
                      <circle className="macro-ring-bg" cx="60" cy="60" r={46} />
                      <circle
                        className="macro-ring-protein"
                        cx="60"
                        cy="60"
                        r={46}
                        strokeDasharray={`${(goal.percent / 100) * 289} 289`}
                      />
                      <text x="50%" y="52%" textAnchor="middle" className="macro-ring-number">{goal.percent}%</text>
                      <text x="50%" y="62%" textAnchor="middle" className="macro-ring-label">{goal.current} / {goal.target} {goal.unit}</text>
                    </svg>
                  </div>
                  <div className="macro-badges" style={{ marginTop: 8, gap: 6 }}>
                    <button className="primary-btn" style={{ width: 'auto', padding: '8px 14px' }} onClick={() => onLogProgress(goal.id)}>+1</button>
                    <button className="secondary-btn" style={{ width: 'auto', padding: '8px 14px' }} onClick={() => onResetGoal(goal.id)}>Reset</button>
                  </div>
                </div>
              ))}
            </div>
            <div style={{ marginTop: 12 }}>
              <button className="secondary-btn" style={{ width: 'auto', padding: '10px 14px' }} onClick={onAddGoal}>Add goal</button>
            </div>
          </div>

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
        </>
      )}
    </div>
  );
}

export default AthletePage;
