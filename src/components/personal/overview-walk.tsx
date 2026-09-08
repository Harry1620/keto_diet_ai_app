import { Activity } from "lucide-react";
import Link from "next/link";

const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const minutes = [20, 30, 15, 35, 25, 45, 30];

export function OverviewWalk() {
  return (
    <Link className="overview-day-card" href="/personal/sports">
      <div className="overview-card-header">
        <span className="overview-card-icon overview-icon-walk" aria-hidden="true">
          <Activity size={18} />
        </span>
        <div className="overview-card-title">
          <h3>Light walk</h3>
          <p>Post-lunch stroll</p>
        </div>
        <time dateTime="14:00">14:00</time>
      </div>

      <div className="overview-card-body">
        <figure className="walking-chart-card">
          <figcaption>
            Weekly walking <span>38m avg</span>
          </figcaption>
          <svg
            viewBox="0 0 280 80"
            role="img"
            aria-label={`Sample weekly walking in minutes: ${days.map((day, i) => `${day} ${minutes[i]}`).join(", ")}`}
          >
            {[16, 40, 64].map((yVal) => (
              <line
                key={yVal}
                x1="8"
                x2="272"
                y1={yVal}
                y2={yVal}
                stroke="var(--line)"
                strokeDasharray="3 3"
              />
            ))}
            <polyline
              points={minutes
                .map((value, i) => `${10 + i * 43.3},${70 - (value / 50) * 55}`)
                .join(" ")}
              fill="none"
              stroke="var(--leaf)"
              strokeWidth="2.5"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
            {minutes.map((value, i) => (
              <circle
                key={i}
                cx={10 + i * 43.3}
                cy={70 - (value / 50) * 55}
                r="3"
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
