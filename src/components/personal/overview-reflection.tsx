"use client";

import { Brain } from "lucide-react";
import Link from "next/link";
import { localDay, useReflection } from "@/components/providers/reflection-provider";

export function OverviewReflection() {
  const { entry } = useReflection();
  const today = entry?.date === localDay() ? entry : null;

  return (
    <Link className="overview-day-card" href="/personal/mental">
      <div className="overview-card-header">
        <span className="overview-card-icon overview-icon-reflection" aria-hidden="true">
          <Brain size={18} />
        </span>
        <div className="overview-card-title">
          <h3>Two-minute reflection</h3>
          <p>{today ? "Today's saved note" : "A thought for today"}</p>
        </div>
        <time dateTime="20:30">20:30</time>
      </div>

      <div className="overview-card-body">
        <div className="reflection-card-content">
          <figcaption>
            Mindset check-in <span>2m</span>
          </figcaption>
          <blockquote className="reflection-card-quote">
            “{today?.body ??
              "You don’t have to do everything today. Give yourself room for one small, kind step."}”
          </blockquote>
        </div>
      </div>

      <div className="overview-card-footer">
        <span>{today?.energy !== undefined ? `Energy · ${today.energy}/5` : "Quiet moment"}</span>
      </div>
    </Link>
  );
}
