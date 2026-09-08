import { Salad } from "lucide-react";
import Link from "next/link";

// Macro values matching the reference design
const sampleMacros = [
  { label: "Carbs", grams: 18, caloriesPerGram: 4, color: "var(--rose)" },
  { label: "Protein", grams: 26, caloriesPerGram: 4, color: "var(--indigo)" },
  { label: "Fat", grams: 28, caloriesPerGram: 9, color: "var(--amber)" },
];

const totalCalories = sampleMacros.reduce(
  (total, macro) => total + macro.grams * macro.caloriesPerGram,
  0,
);

export function OverviewMeal() {
  let cumulativeOffset = 0;
  const segments = sampleMacros.map((macro) => {
    const share = ((macro.grams * macro.caloriesPerGram) / totalCalories) * 100;
    const start = cumulativeOffset;
    cumulativeOffset += share;
    return { ...macro, share, start };
  });

  return (
    <Link className="overview-day-card" href="/personal/meals" aria-label="View lunch in Meals">
      <div className="overview-card-header">
        <span className="overview-card-icon overview-icon-meal" aria-hidden="true">
          <Salad size={19} />
        </span>
        <div className="overview-card-title">
          <h3>Lunch</h3>
          <p>Palak paneer bowl</p>
        </div>
        <time className="overview-time-badge" dateTime="13:00">
          13:00
        </time>
      </div>

      <div className="overview-card-body">
        <div className="meal-nutrition-compact">
          <div className="meal-nutrition-ring" aria-hidden="true">
            <svg viewBox="0 0 100 100" fill="none" aria-hidden="true">
              {segments.map((seg) => (
                <circle
                  key={seg.label}
                  cx="50"
                  cy="50"
                  r="38"
                  pathLength="100"
                  stroke={seg.color}
                  strokeWidth="11"
                  strokeDasharray={`${seg.share - 2.5} ${102.5 - seg.share}`}
                  strokeDashoffset={-seg.start}
                  strokeLinecap="round"
                  transform="rotate(-90 50 50)"
                />
              ))}
            </svg>
            <span className="meal-nutrition-center">
              <strong>{totalCalories}</strong>
              <small>kcal</small>
            </span>
          </div>
          <div className="meal-legend-vertical">
            {sampleMacros.map((macro) => (
              <div key={macro.label} className="meal-legend-row">
                <span className="macro-dot-label">
                  <i style={{ background: macro.color }} aria-hidden="true" />
                  {macro.label}
                </span>
                <strong>{macro.grams}g</strong>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="overview-card-footer">
        <span>Leafy greens & seeds</span>
      </div>
    </Link>
  );
}
