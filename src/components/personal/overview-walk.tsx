import { Activity } from "lucide-react";
import Link from "next/link";

const chartPoints = [
  { day: "Mon", x: 12, y: 44, value: 20 },
  { day: "Tue", x: 48, y: 32, value: 30 },
  { day: "Wed", x: 84, y: 46, value: 15 },
  { day: "Thu", x: 120, y: 28, value: 35 },
  { day: "Fri", x: 156, y: 38, value: 25 },
  { day: "Sat", x: 192, y: 12, value: 45 },
  { day: "Sun", x: 228, y: 28, value: 30 },
];

const polylinePoints = chartPoints.map((p) => `${p.x},${p.y}`).join(" ");

export function OverviewWalk() {
  return (
    <Link className="overview-day-card" href="/personal/sports" aria-label="View activity in Sports">
      <div className="overview-card-header">
        <span className="overview-card-icon overview-icon-walk" aria-hidden="true">
          <Activity size={19} />
        </span>
        <div className="overview-card-title">
          <h3>Light walk</h3>
          <p>Post-lunch stroll</p>
        </div>
        <time className="overview-time-badge" dateTime="14:00">14:00</time>
      </div>

      <div className="overview-card-body">
        <figure className="walking-chart-card">
          <figcaption>
            <span>Weekly walking</span>
            <span className="walking-stat-highlight">38m avg</span>
          </figcaption>
          <svg
            viewBox="0 0 240 60"
            role="img"
            aria-label="Weekly walking trend: 38 minutes average"
          >
            {[18, 38].map((yVal) => (
              <line
                key={yVal}
                x1="4"
                x2="236"
                y1={yVal}
                y2={yVal}
                stroke="var(--line)"
                strokeDasharray="3 3"
                strokeWidth="1"
              />
            ))}
            <polyline
              points={polylinePoints}
              fill="none"
              stroke="var(--leaf)"
              strokeWidth="2.5"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
            {chartPoints.map((p) => (
              <circle
                key={p.day}
                cx={p.x}
                cy={p.y}
                r="3.5"
                fill="var(--leaf)"
              />
            ))}
          </svg>
        </figure>
      </div>

      <div className="overview-card-footer">
        <span>12 min above goal</span>
      </div>
    </Link>
  );
}

