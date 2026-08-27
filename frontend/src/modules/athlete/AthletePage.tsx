import "../../App.css";
import { useEffect, useMemo, useState } from "react";
import {
  fetchLatestSportsScore,
  fetchSportsGoals,
  fetchSportsScoreHistory,
  fetchSportsStats,
  saveSportsGoals,
} from "./api";
import PerformanceCheckIn from "./PerformanceCheckIn";
import PerformanceDashboard from "./PerformanceDashboard";
import PageSkeleton from "../../components/PageSkeleton";
import type { SportsGoal, SportsStats, WeeklySportsScore } from "./types";

const fallbackStats: SportsStats = {
  weeklyMinutes: 245,
  calories: 1850,
  sessions: 5,
  pr: "5K in 26:40",
};

const defaultGoals: SportsGoal[] = [
  { id: "g1", title: "Cardio minutes", target: 180, unit: "min", current: 120 },
  {
    id: "g2",
    title: "Strength sessions",
    target: 4,
    unit: "sessions",
    current: 2,
  },
  { id: "g3", title: "Mobility days", target: 3, unit: "days", current: 1 },
];

const mockSessions = [
  {
    day: "Mon",
    title: "Pull + Core",
    detail: "Rows, Pull-ups, Planks",
    intensity: "High",
    duration: "55m",
  },
  {
    day: "Tue",
    title: "Zone 2 Run",
    detail: "45 min easy",
    intensity: "Medium",
    duration: "45m",
  },
  {
    day: "Thu",
    title: "Lower Body",
    detail: "Squats, RDL, Lunges",
    intensity: "High",
    duration: "60m",
  },
  {
    day: "Sat",
    title: "Mobility + Walk",
    detail: "Hips/Shoulders, 6k steps",
    intensity: "Low",
    duration: "40m",
  },
];

const mockLeaderboard = [
  { name: "Aditi", metric: "Minutes", value: 310 },
  { name: "Rohan", metric: "Minutes", value: 280 },
  { name: "You", metric: "Minutes", value: 245 },
  { name: "Neha", metric: "Minutes", value: 210 },
];

type GoalEdit = {
  id: string;
  title: string;
  target: number;
  unit: string;
  current: number;
};

type SportsTab = "goals" | "performance";

function scoreColor(score: number): string {
  if (score >= 80) return "var(--accent-neon)";
  if (score >= 60) return "#f59e0b";
  if (score >= 40) return "#f97316";
  return "#ef4444";
}

function AthletePage() {
  const [activeTab, setActiveTab] = useState<SportsTab>("goals");
  const [performanceMode, setPerformanceMode] = useState<
    "dashboard" | "checkin"
  >("checkin");
  const [goals, setGoals] = useState<SportsGoal[]>([]);
  const [stats, setStats] = useState<SportsStats | null>(null);
  const [latestScore, setLatestScore] = useState<WeeklySportsScore | null>(
    null,
  );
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

        setGoals(
          remoteGoals && remoteGoals.length ? remoteGoals : defaultGoals,
        );
        setStats(remoteStats || fallbackStats);
        const score = latest.success && latest.score ? latest.score : null;
        setLatestScore(score);
        setScoreHistory(history.history || []);
        setPerformanceMode(score ? "dashboard" : "checkin");
        setError(null);
      } catch {
        setError("Unable to load sports data. Showing defaults.");
        setGoals(defaultGoals);
        setStats(fallbackStats);
        setScoreHistory([]);
        setPerformanceMode("checkin");
      } finally {
        setLoading(false);
      }
    };

    load();
  }, []);

  const goalPercents = useMemo(
    () =>
      goals.map((g) => ({
        ...g,
        percent:
          g.target > 0
            ? Math.min(100, Math.round((g.current / g.target) * 100))
            : 0,
      })),
    [goals],
  );

  useEffect(() => {
    if (goals.length === 0) return;
    saveSportsGoals(goals).catch(() => {
      // Keep local optimistic UI even if save fails.
    });
  }, [goals]);

  const onLogProgress = (id: string) => {
    setGoals((prev) =>
      prev.map((g) =>
        g.id === id ? { ...g, current: Math.min(g.target, g.current + 1) } : g,
      ),
    );
  };

  const onResetGoal = (id: string) => {
    setGoals((prev) =>
      prev.map((g) => (g.id === id ? { ...g, current: 0 } : g)),
    );
  };

  const onChangeGoal = (id: string, field: keyof GoalEdit, value: string) => {
    setGoals((prev) =>
      prev.map((g) => {
        if (g.id !== id) return g;
        if (field === "title" || field === "unit")
          return { ...g, [field]: value } as GoalEdit;
        const numeric = Number(value) || 0;
        return { ...g, [field]: numeric } as GoalEdit;
      }),
    );
  };

  const onAddGoal = () => {
    const newGoal: SportsGoal = {
      id: `g-${Date.now()}`,
      title: "New goal",
      target: 1,
      unit: "units",
      current: 0,
    };
    setGoals((prev) => [...prev, newGoal]);
  };

  const displayStats = stats || fallbackStats;
  const totalGoalProgress = goalPercents.length
    ? Math.round(
        goalPercents.reduce((sum, goal) => sum + goal.percent, 0) /
          goalPercents.length,
      )
    : 0;
  const completedGoals = goalPercents.filter(
    (goal) => goal.percent >= 100,
  ).length;
  const earnedXp = Math.min(
    999,
    displayStats.sessions * 35 +
      completedGoals * 100 +
      Math.round(totalGoalProgress * 1.5),
  );
  const level = Math.max(1, Math.floor(earnedXp / 250) + 1);
  const levelXp = earnedXp % 250;
  const streakDays = Math.max(1, Math.min(7, displayStats.sessions));

  if (loading) {
    return (
      <PageSkeleton
        page="athlete"
        label="Loading your latest goals and readiness snapshot"
      />
    );
  }

  return (
    <div className="planner-page" style={{ paddingTop: 12 }}>
      <div className="planner-card" style={{ marginBottom: 12 }}>
        <div className="risk-label" style={{ marginBottom: 4 }}>
          Beta module
        </div>
        <div className="risk-value" style={{ margin: 0 }}>
          Goals and readiness snapshots are for MVP testing and may reset.
        </div>
      </div>

      {error && (
        <div className="planner-card warning" style={{ marginBottom: 12 }}>
          <div className="risk-label" style={{ marginBottom: 4 }}>
            Heads up
          </div>
          <div className="risk-value" style={{ margin: 0 }}>
            {error}
          </div>
        </div>
      )}

      <section className="sports-command-hero fade-in">
        <div className="sports-command-copy">
          <span className="sports-command-kicker">YOUR TRAINING ARENA</span>
          <h1>Move. Score. Level up.</h1>
          <p>
            Turn every workout into progress, build your streak, and train
            smarter with a weekly readiness signal.
          </p>
          <div
            className="sports-command-tags"
            aria-label="Current sports achievements"
          >
            <span>{streakDays} day streak</span>
            <span>{completedGoals} quests cleared</span>
            <span>{earnedXp} total XP</span>
          </div>
        </div>
        <div
          className="sports-level-card"
          aria-label={`Level ${level}, ${levelXp} of 250 experience points`}
        >
          <div className="sports-level-orbit">
            <strong>{level}</strong>
            <span>LEVEL</span>
          </div>
          <div className="sports-level-progress">
            <div>
              <span>Next level</span>
              <strong>{levelXp} / 250 XP</strong>
            </div>
            <div className="sports-xp-track">
              <span style={{ width: `${(levelXp / 250) * 100}%` }} />
            </div>
            <small>{250 - levelXp} XP to unlock the next badge</small>
          </div>
        </div>
      </section>

      <div
        className="sports-tabs"
        role="tablist"
        aria-label="Sports module tabs"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "goals"}
          className={activeTab === "goals" ? "is-active" : ""}
          onClick={() => setActiveTab("goals")}
        >
          <span className="sports-tab-icon">Q</span>
          <span>
            <strong>Quests</strong>
            <small>Goals & sessions</small>
          </span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "performance"}
          className={activeTab === "performance" ? "is-active" : ""}
          onClick={() => setActiveTab("performance")}
        >
          <span className="sports-tab-icon">P</span>
          <span>
            <strong>Power Lab</strong>
            <small>Readiness check-in</small>
          </span>
        </button>
      </div>

      {latestScore && (
        <div className="sports-mini-score fade-in">
          <p>Latest readiness snapshot</p>
          <strong style={{ color: scoreColor(latestScore.readinessScore) }}>
            {latestScore.readinessScore}
          </strong>
          <span>{latestScore.momentumStatus.toUpperCase()} momentum</span>
        </div>
      )}

      {activeTab === "performance" ? (
        performanceMode === "dashboard" && latestScore ? (
          <PerformanceDashboard
            latestScore={latestScore}
            history={scoreHistory}
            onRunCheckIn={() => setPerformanceMode("checkin")}
          />
        ) : (
          <PerformanceCheckIn
            onScoreSaved={(score) => {
              setLatestScore(score);
              setScoreHistory((prev) => {
                const deduped = prev.filter(
                  (item) => item.weekStart !== score.weekStart,
                );
                return [...deduped, score]
                  .sort((a, b) => a.weekStart.localeCompare(b.weekStart))
                  .slice(-4);
              });
              setPerformanceMode("dashboard");
            }}
          />
        )
      ) : (
        <>
          <div className="sports-quest-card sports-overview-card fade-in">
            <div
              className="summary-header"
              style={{ alignItems: "flex-start" }}
            >
              <div>
                <span className="sports-section-kicker">WEEKLY SCOREBOARD</span>
                <h2 className="sports-section-title">Your training pulse</h2>
                <p className="sports-section-copy">
                  Every session moves your season forward.
                </p>
              </div>
              <div className="macro-ring">
                <svg viewBox="0 0 120 120" className="macro-ring-svg">
                  <circle className="macro-ring-bg" cx="60" cy="60" r={46} />
                  <circle
                    className="macro-ring-protein"
                    cx="60"
                    cy="60"
                    r={46}
                    strokeDasharray={`${Math.min(289, (displayStats.sessions / 8) * 289)} 289`}
                  />
                  <circle
                    className="macro-ring-fat"
                    cx="60"
                    cy="60"
                    r={46}
                    strokeDasharray={`${Math.min(289, (displayStats.weeklyMinutes / 360) * 289)} 289`}
                    strokeDashoffset="-180"
                  />
                  <circle
                    className="macro-ring-carbs"
                    cx="60"
                    cy="60"
                    r={46}
                    strokeDasharray={`${Math.min(289, (displayStats.calories / 2800) * 289)} 289`}
                    strokeDashoffset="-260"
                  />
                  <text
                    x="50%"
                    y="52%"
                    textAnchor="middle"
                    className="macro-ring-number"
                  >
                    {Math.min(
                      100,
                      Math.round((displayStats.weeklyMinutes / 360) * 100),
                    )}
                    %
                  </text>
                  <text
                    x="50%"
                    y="62%"
                    textAnchor="middle"
                    className="macro-ring-label"
                  >
                    Weekly Volume
                  </text>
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
                <div className="risk-value">
                  {displayStats.weeklyMinutes} min
                </div>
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

          <div className="sports-quest-card fade-in">
            <div className="sports-section-heading">
              <div>
                <span className="sports-section-kicker">ACTIVE QUESTS</span>
                <h3 className="sports-section-title">Weekly missions</h3>
                <p className="sports-section-copy">
                  Log a rep to earn XP and close your rings.
                </p>
              </div>
              <span className="sports-reward-pill">+25 XP per log</span>
            </div>
            <div className="sports-goals-grid">
              {goalPercents.map((goal) => (
                <article
                  key={goal.id}
                  className={`sports-goal-card ${goal.percent >= 100 ? "is-complete" : ""}`}
                >
                  <div className="sports-goal-card-top">
                    <span className="sports-quest-number">
                      QUEST{" "}
                      {String(goalPercents.indexOf(goal) + 1).padStart(2, "0")}
                    </span>
                    <span className="sports-goal-xp">
                      {goal.percent >= 100 ? "CLEARED" : `${goal.percent}%`}
                    </span>
                  </div>
                  <div
                    style={{
                      display: "flex",
                      gap: 8,
                      flexDirection: "column",
                      marginBottom: 6,
                    }}
                  >
                    <input
                      className="inline-input"
                      value={goal.title}
                      onChange={(e) =>
                        onChangeGoal(goal.id, "title", e.target.value)
                      }
                      aria-label="Goal title"
                    />
                    <div style={{ display: "flex", gap: 8 }}>
                      <input
                        className="inline-input"
                        style={{ maxWidth: 90 }}
                        type="number"
                        value={goal.target}
                        onChange={(e) =>
                          onChangeGoal(goal.id, "target", e.target.value)
                        }
                        aria-label="Goal target"
                      />
                      <input
                        className="inline-input"
                        style={{ maxWidth: 90 }}
                        value={goal.unit}
                        onChange={(e) =>
                          onChangeGoal(goal.id, "unit", e.target.value)
                        }
                        aria-label="Goal unit"
                      />
                    </div>
                  </div>
                  <div className="macro-ring" style={{ gap: 6 }}>
                    <svg viewBox="0 0 120 120" className="macro-ring-svg">
                      <circle
                        className="macro-ring-bg"
                        cx="60"
                        cy="60"
                        r={46}
                      />
                      <circle
                        className="macro-ring-protein"
                        cx="60"
                        cy="60"
                        r={46}
                        strokeDasharray={`${(goal.percent / 100) * 289} 289`}
                      />
                      <text
                        x="50%"
                        y="52%"
                        textAnchor="middle"
                        className="macro-ring-number"
                      >
                        {goal.percent}%
                      </text>
                      <text
                        x="50%"
                        y="62%"
                        textAnchor="middle"
                        className="macro-ring-label"
                      >
                        {goal.current} / {goal.target} {goal.unit}
                      </text>
                    </svg>
                  </div>
                  <div className="sports-goal-actions">
                    <button
                      className="sports-log-btn"
                      onClick={() => onLogProgress(goal.id)}
                      disabled={goal.percent >= 100}
                    >
                      {goal.percent >= 100
                        ? "Quest complete"
                        : "+ Log progress"}
                    </button>
                    <button
                      className="sports-reset-btn"
                      onClick={() => onResetGoal(goal.id)}
                    >
                      Reset
                    </button>
                  </div>
                </article>
              ))}
            </div>
            <button className="sports-add-quest" onClick={onAddGoal}>
              + Create a new quest
            </button>
          </div>

          <div className="sports-quest-card fade-in">
            <div className="sports-section-heading">
              <div>
                <span className="sports-section-kicker">YOUR PLAYLIST</span>
                <h3 className="sports-section-title">This week</h3>
              </div>
              <span className="sports-reward-pill">
                {mockSessions.length} planned sessions
              </span>
            </div>
            <div className="sports-session-grid">
              {mockSessions.map((s) => (
                <article
                  key={`${s.day}-${s.title}`}
                  className="sports-session-card"
                >
                  <div className="sports-session-day">{s.day}</div>
                  <h4>{s.title}</h4>
                  <p className="meal-name" style={{ marginBottom: 6 }}>
                    {s.detail}
                  </p>
                  <div
                    className="macro-badges"
                    style={{ flexWrap: "wrap", gap: 8 }}
                  >
                    <span className="macro-badge protein">{s.intensity}</span>
                    <span className="macro-badge carbs">{s.duration}</span>
                  </div>
                </article>
              ))}
            </div>
          </div>

          <div className="sports-quest-card fade-in">
            <div className="sports-section-heading">
              <div>
                <span className="sports-section-kicker">FRIENDLY RIVALRY</span>
                <h3 className="sports-section-title">Crew leaderboard</h3>
              </div>
              <span className="sports-reward-pill">Top 3 this week</span>
            </div>
            <div
              className="plan-grid"
              style={{ gridTemplateColumns: "1fr", gap: 10 }}
            >
              {mockLeaderboard.map((p) => (
                <div
                  key={p.name}
                  className="plan-day-card"
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 12,
                    minHeight: 64,
                    padding: 12,
                  }}
                >
                  <div className="plan-accent" />
                  <div
                    style={{
                      width: 36,
                      height: 36,
                      borderRadius: "50%",
                      background: "var(--accent-gradient)",
                      display: "grid",
                      placeItems: "center",
                      color: "#0f172a",
                      fontWeight: 700,
                    }}
                  >
                    {p.name.charAt(0)}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div className="meal-name" style={{ marginBottom: 4 }}>
                      {p.name}
                    </div>
                    <div className="gauge-bar-bg" style={{ height: 6 }}>
                      <div
                        className="gauge-fill safe"
                        style={{
                          width: `${Math.min(100, (p.value / 320) * 100)}%`,
                        }}
                      ></div>
                    </div>
                  </div>
                  <div className="risk-value" style={{ margin: 0 }}>
                    {p.value}
                  </div>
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
