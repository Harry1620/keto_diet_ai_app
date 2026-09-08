"use client";

import { Brain } from "lucide-react";
import Link from "next/link";
import { localDay, useReflection } from "@/components/providers/reflection-provider";

export function OverviewReflection() {
  const { entry } = useReflection();
  const today = entry?.date === localDay() ? entry : null;

  return (
    <Link
      className="overview-day-card overview-reflection-card"
      href="/personal/mental"
      aria-label="View daily reflection in Mental"
    >
      <div className="overview-card-header">
        <span className="overview-card-icon overview-icon-reflection" aria-hidden="true">
          <Brain size={19} />
        </span>
        <div className="overview-card-title">
          <div className="flex items-center justify-between">
            <h3>Two-minute reflection</h3>
            <span className="overview-time-text">20:30</span>
          </div>
          <p>{today ? "Today's saved note" : "A thought for today"}</p>
        </div>
      </div>

      <div className="overview-card-body">
        <p className="overview-reflection-quote">
          {today?.body ??
            "You don’t have to do everything today. Give yourself room for one small, kind step."}
        </p>
      </div>
    </Link>
  );
}

