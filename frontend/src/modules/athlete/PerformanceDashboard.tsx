import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import type { WeeklySportsScore } from './types';

interface PerformanceDashboardProps {
  latestScore: WeeklySportsScore;
  history: WeeklySportsScore[];
  onRunCheckIn: () => void;
}

type TrendPoint = {
  x: number;
  y: number;
  score: WeeklySportsScore;
};

interface ChartHoverState {
  activeWeekStart: string | null;
}

const MOMENTUM_META = {
  up: { icon: 'UP', label: 'Accelerating', className: 'up' },
  stable: { icon: 'STABLE', label: 'Stable', className: 'stable' },
  down: { icon: 'DOWN', label: 'Declining', className: 'down' },
} as const;

function buildActionSignals(score: WeeklySportsScore): string[] {
  const notes: string[] = [];

  if (score.burnoutStatus === 'red') {
    notes.push('Recovery is lagging behind effort. Schedule a deload or lighter microcycle this week.');
  }

  if (score.recoveryScore < 6) {
    notes.push('Increase sleep consistency and add one low-intensity day to restore capacity.');
  }

  if (score.loadScore >= 8 && score.recoveryScore <= 6) {
    notes.push('High load plus weak recovery detected. Keep quality sessions but cut overall volume by 15%.');
  }

  if (score.momentumStatus === 'down') {
    notes.push('Momentum is dropping. Prioritize form quality and shorter sessions for the next 3 days.');
  }

  if (score.cnsFatigue !== null && score.cnsFatigue >= 7) {
    notes.push('CNS fatigue is elevated. Replace heavy compounds with technique and speed work.');
  }

  if (score.vo2Proxy !== null && score.vo2Proxy < 5) {
    notes.push('Aerobic capacity trend is low. Add one extended zone-2 run before adding intensity.');
  }

  if (notes.length === 0) {
    notes.push('Performance trend is steady. Continue progressive overload while keeping recovery habits consistent.');
  }

  return notes.slice(0, 3);
}

function scoreHue(score: number): string {
  if (score >= 80) return 'var(--accent-neon)';
  if (score >= 60) return '#f59e0b';
  if (score >= 40) return '#fb923c';
  return '#ef4444';
}

function burnoutLabel(status: WeeklySportsScore['burnoutStatus']): string {
  if (status === 'green') return 'Green';
  if (status === 'yellow') return 'Yellow';
  return 'Red';
}

function formatWeekLabel(isoDate: string): string {
  const date = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return isoDate;
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

function chartPath(points: TrendPoint[]): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  return points
    .map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x} ${point.y}`)
    .join(' ');
}

function compareLine(points: Array<{ x: number; y: number }>): string {
  if (points.length === 0) return '';
  return points
    .map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x} ${point.y}`)
    .join(' ');
}

function normalizedY(value: number, top: number, height: number): number {
  const clamped = Math.min(10, Math.max(0, value));
  return top + (1 - clamped / 10) * height;
}

function PerformanceDashboard({ latestScore, history, onRunCheckIn }: PerformanceDashboardProps) {
  const [hover, setHover] = useState<ChartHoverState>({ activeWeekStart: null });
  const [compareMode, setCompareMode] = useState(true);

  const timeline = useMemo(() => {
    const map = new Map<string, WeeklySportsScore>();
    history.forEach((item) => map.set(item.weekStart, item));
    map.set(latestScore.weekStart, latestScore);
    return Array.from(map.values())
      .sort((a, b) => a.weekStart.localeCompare(b.weekStart))
      .slice(-4);
  }, [history, latestScore]);

  useEffect(() => {
    if (timeline.length <= 1) {
      setCompareMode(false);
    }
  }, [timeline.length]);

  const showCompare = compareMode && timeline.length > 1;

  const chart = useMemo(() => {
    const width = 640;
    const height = 250;
    const top = 22;
    const right = 24;
    const bottom = 40;
    const left = 32;

    const chartWidth = width - left - right;
    const chartHeight = height - top - bottom;

    const points = timeline.map((item, index): TrendPoint => {
      const x = timeline.length <= 1
        ? left + chartWidth / 2
        : left + (index / (timeline.length - 1)) * chartWidth;
      const y = top + (1 - item.readinessScore / 100) * chartHeight;
      return { x, y, score: item };
    });

    const line = chartPath(points);
    const area = points.length > 0
      ? `${line} L ${points[points.length - 1].x} ${height - bottom} L ${points[0].x} ${height - bottom} Z`
      : '';

    const compareTop = 22;
    const compareHeight = 66;

    const loadPoints = timeline.map((item, index) => {
      const x = timeline.length <= 1
        ? left + chartWidth / 2
        : left + (index / (timeline.length - 1)) * chartWidth;
      return { x, y: normalizedY(item.loadScore, compareTop, compareHeight), weekStart: item.weekStart, value: item.loadScore };
    });

    const recoveryPoints = timeline.map((item, index) => {
      const x = timeline.length <= 1
        ? left + chartWidth / 2
        : left + (index / (timeline.length - 1)) * chartWidth;
      return {
        x,
        y: normalizedY(item.recoveryScore, compareTop, compareHeight),
        weekStart: item.weekStart,
        value: item.recoveryScore,
      };
    });

    return {
      width,
      height,
      top,
      bottom,
      points,
      line,
      area,
      compareTop,
      compareHeight,
      loadPoints,
      recoveryPoints,
      loadLine: compareLine(loadPoints),
      recoveryLine: compareLine(recoveryPoints),
    };
  }, [timeline]);

  const readinessColor = scoreHue(latestScore.readinessScore);
  const actionSignals = useMemo(() => buildActionSignals(latestScore), [latestScore]);
  const momentum = MOMENTUM_META[latestScore.momentumStatus];
  const burnoutAlert = useMemo(() => {
    if (latestScore.burnoutStatus === 'red') {
      return {
        tone: 'danger',
        text: 'Recovery lagging behind training intensity. Downshift load and prioritize recovery before the next hard block.',
      };
    }

    if (latestScore.burnoutStatus === 'yellow') {
      return {
        tone: 'warning',
        text: 'Burnout radar is elevated. Keep sessions focused and expand sleep + recovery windows this week.',
      };
    }

    return null;
  }, [latestScore.burnoutStatus]);
  const readinessRingStyle = useMemo(
    () => ({
      '--score-color': readinessColor,
      '--score-angle': `${latestScore.readinessScore * 3.6}deg`,
    }) as CSSProperties,
    [readinessColor, latestScore.readinessScore],
  );

  return (
    <section className="performance-deck fade-in">
      <header className="performance-hero">
        <div className="performance-readiness-ring" style={readinessRingStyle}>
          <div className="performance-readiness-inner">
            <span>Readiness</span>
            <strong>{latestScore.readinessScore}</strong>
            <small>/100</small>
          </div>
        </div>

        <div className="performance-hero-copy">
          <p className="performance-kicker">Current Weekly Snapshot</p>
          <h3>Train with signal, not guesswork.</h3>
          <p>
            Your readiness engine combines recovery state, fatigue, stress, and cognitive sharpness into one actionable score.
          </p>

          <div className="performance-hero-badges">
            <span className={`performance-badge momentum-${momentum.className}`}>
              {momentum.icon} {momentum.label}
            </span>
            <span className={`performance-badge burnout-${latestScore.burnoutStatus}`}>
              Burnout Radar {burnoutLabel(latestScore.burnoutStatus)}
            </span>
          </div>

          <button type="button" className="performance-checkin-btn" onClick={onRunCheckIn}>
            Run New Weekly Check-In
          </button>
        </div>
      </header>

      {burnoutAlert && (
        <div className={`performance-burnout-alert ${burnoutAlert.tone}`}>
          <strong>Burnout Radar {burnoutLabel(latestScore.burnoutStatus)}</strong>
          <span>{burnoutAlert.text}</span>
        </div>
      )}

      <div className="performance-metrics-grid">
        <article className="performance-metric-card">
          <p>Training Load Score</p>
          <strong>{latestScore.loadScore.toFixed(1)}</strong>
          <small>Scale: 0-10</small>
        </article>
        <article className="performance-metric-card">
          <p>Recovery Capacity</p>
          <strong>{latestScore.recoveryScore.toFixed(1)}</strong>
          <small>Scale: 0-10</small>
        </article>
        <article className="performance-metric-card">
          <p>Recovery Elasticity</p>
          <strong>{latestScore.elasticityScore.toFixed(1)}</strong>
          <small>Scale: 0-10</small>
        </article>
        <article className="performance-metric-card">
          <p>Burnout Index</p>
          <strong>{latestScore.burnoutIndex.toFixed(1)}</strong>
          <small>{burnoutLabel(latestScore.burnoutStatus)} zone</small>
        </article>
      </div>

      <div className="performance-advanced-grid">
        {latestScore.strengthIndex !== null && (
          <article className="performance-advanced-card">
            <h4>Strength Progression Index</h4>
            <strong>{latestScore.strengthIndex.toFixed(1)}</strong>
            <p>Lift progression index over baseline trend.</p>
          </article>
        )}

        {latestScore.vo2Proxy !== null && (
          <article className="performance-advanced-card">
            <h4>Endurance Capacity Index</h4>
            <strong>{latestScore.vo2Proxy.toFixed(1)}</strong>
            <p>VO2 proxy from duration, recovery, and resting HR signal.</p>
          </article>
        )}

        {latestScore.cnsFatigue !== null && (
          <article className="performance-advanced-card">
            <h4>CNS Fatigue Indicator</h4>
            <strong>{latestScore.cnsFatigue.toFixed(1)}</strong>
            <p>Neural load index based on intensity and restorative quality.</p>
          </article>
        )}

        {latestScore.enduranceMomentum !== null && (
          <article className="performance-advanced-card">
            <h4>Endurance Momentum</h4>
            <strong>{latestScore.enduranceMomentum > 0 ? '+' : ''}{latestScore.enduranceMomentum.toFixed(1)}</strong>
            <p>Week-over-week long-run duration change.</p>
          </article>
        )}
      </div>

      <article className="performance-chart-card">
        <div className="performance-chart-head">
          <h4>4-Week Readiness Trend</h4>
          <div className="performance-chart-head-controls">
            <span>{timeline.length} snapshots</span>
            {timeline.length > 1 && (
              <button
                type="button"
                className={`performance-compare-toggle ${compareMode ? 'is-on' : ''}`}
                onClick={() => setCompareMode((prev) => !prev)}
              >
                {compareMode ? 'Compare On' : 'Compare Off'}
              </button>
            )}
          </div>
        </div>

        {showCompare && (
          <div className="performance-compare-legend">
            <span><i className="line-readiness" /> Readiness</span>
            <span><i className="line-load" /> Load</span>
            <span><i className="line-recovery" /> Recovery</span>
          </div>
        )}

        <svg viewBox={`0 0 ${chart.width} ${chart.height}`} className="performance-trend-svg" role="img" aria-label="Readiness trend chart">
          <defs>
            <linearGradient id="trendLine" x1="0%" x2="100%" y1="0%" y2="0%">
              <stop offset="0%" stopColor="#4fc3f7" />
              <stop offset="100%" stopColor="#39ff14" />
            </linearGradient>
            <linearGradient id="trendArea" x1="0%" x2="0%" y1="0%" y2="100%">
              <stop offset="0%" stopColor="rgba(79,195,247,0.35)" />
              <stop offset="100%" stopColor="rgba(57,255,20,0.02)" />
            </linearGradient>
            <linearGradient id="compareLoad" x1="0%" x2="100%" y1="0%" y2="0%">
              <stop offset="0%" stopColor="#fbbf24" />
              <stop offset="100%" stopColor="#fb923c" />
            </linearGradient>
            <linearGradient id="compareRecovery" x1="0%" x2="100%" y1="0%" y2="0%">
              <stop offset="0%" stopColor="#22d3ee" />
              <stop offset="100%" stopColor="#10b981" />
            </linearGradient>
          </defs>

          {showCompare && (
            <>
              <rect
                x="32"
                y={chart.compareTop}
                width={chart.width - 56}
                height={chart.compareHeight}
                fill="rgba(12, 28, 39, 0.45)"
                stroke="rgba(148, 185, 202, 0.2)"
              />
              {chart.loadLine && (
                <path
                  d={chart.loadLine}
                  fill="none"
                  stroke="url(#compareLoad)"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeDasharray="5 4"
                />
              )}
              {chart.recoveryLine && (
                <path
                  d={chart.recoveryLine}
                  fill="none"
                  stroke="url(#compareRecovery)"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeDasharray="5 4"
                />
              )}
            </>
          )}

          <line x1="32" y1={chart.height - chart.bottom} x2={chart.width - 24} y2={chart.height - chart.bottom} stroke="rgba(148, 185, 202, 0.34)" />

          {chart.area && <path d={chart.area} fill="url(#trendArea)" />}
          {chart.line && <path d={chart.line} fill="none" stroke="url(#trendLine)" strokeWidth="3.5" strokeLinecap="round" />}

          {chart.points.map((point) => (
            <g key={point.score.weekStart}>
              <circle cx={point.x} cy={point.y} r="6" fill="rgba(79, 195, 247, 0.26)" />
              <circle cx={point.x} cy={point.y} r="4" fill="#4fc3f7" />
              <circle cx={point.x} cy={point.y} r="2" fill="#f4ffff" />
              <rect
                x={point.x - 13}
                y={chart.top}
                width="26"
                height={chart.height - chart.top - chart.bottom + 8}
                fill="transparent"
                tabIndex={0}
                onMouseEnter={() => setHover({ activeWeekStart: point.score.weekStart })}
                onFocus={() => setHover({ activeWeekStart: point.score.weekStart })}
                onMouseLeave={() => setHover({ activeWeekStart: null })}
                onBlur={() => setHover({ activeWeekStart: null })}
              />

              {hover.activeWeekStart === point.score.weekStart && (
                <g>
                  <rect
                    x={point.x - 84}
                    y={point.y - 66}
                    width="168"
                    height="48"
                    rx="10"
                    fill="rgba(6, 15, 22, 0.94)"
                    stroke="rgba(79, 195, 247, 0.48)"
                  />
                  <text x={point.x} y={point.y - 48} textAnchor="middle" className="performance-trend-tooltip-title">
                    {formatWeekLabel(point.score.weekStart)}
                  </text>
                  <text x={point.x} y={point.y - 30} textAnchor="middle" className="performance-trend-tooltip-body">
                    Readiness {point.score.readinessScore} | Load {point.score.loadScore.toFixed(1)} | Recovery {point.score.recoveryScore.toFixed(1)}
                  </text>
                </g>
              )}

              <text x={point.x} y={chart.height - 14} textAnchor="middle" className="performance-trend-label">
                {formatWeekLabel(point.score.weekStart)}
              </text>
            </g>
          ))}
        </svg>

        {timeline.length <= 1 && (
          <p className="performance-chart-empty">
            Add more weekly check-ins to unlock momentum trend and compare overlay.
          </p>
        )}
      </article>

      <article className="performance-intelligence-card">
        <h4>Training Intelligence</h4>
        <ul>
          {actionSignals.map((signal) => <li key={signal}>{signal}</li>)}
        </ul>
      </article>
    </section>
  );
}

export default PerformanceDashboard;
