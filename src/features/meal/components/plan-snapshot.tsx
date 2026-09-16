"use client";

import type { MealPlan } from "@convex/meals/lib/week";
import { Badge } from "@/components/ui/badge";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Metric, MetricRow } from "@/components/ui/metric";
import { cn } from "@/lib/utils";

export function PlanSnapshot({ plan }: { plan: MealPlan }) {
  const { protein, fat, carbs } = plan.macroSplit;

  return (
    <Card className="grid gap-layout">
      <div className="flex flex-col items-start justify-between gap-5 sm:flex-row">
        <CardHeader className="mb-0 block">
          <Badge>Health risk snapshot</Badge>
          <CardTitle className="mt-3 text-xl">Metabolic signals</CardTitle>
          <CardDescription>
            From the {plan.markerCount} marker{plan.markerCount === 1 ? "" : "s"} found in your
            report
          </CardDescription>
        </CardHeader>
        <div className="max-w-md border-t border-line pt-4 sm:max-w-sm sm:border-l sm:border-t-0 sm:pl-6 sm:pt-0">
          <h3 className="text-sm font-semibold">How your macros are divided</h3>
          <p className="mt-2 text-detail leading-relaxed text-ink-soft">
            Most of your daily energy comes from fat at {fat}%. Protein accounts for {protein}%,
            while carbohydrates make up the remaining {carbs}%.
          </p>
          <p className="mt-2 text-xs leading-relaxed text-ink-soft">
            These percentages describe calories, not the number of grams you eat. Your daily gram
            targets are listed below.
          </p>
        </div>
      </div>

      <ul className="grid gap-3 md:grid-cols-3">
        {plan.signals.map((signal) => (
          <li
            key={signal.key}
            className={cn(
              "rounded-lg border border-line bg-paper p-4",
              signal.flag && "border-amber bg-amber-soft",
            )}
          >
            <span className="text-xs font-bold text-ink-soft">{signal.label}</span>
            {signal.readings.length === 0 ? (
              <p className="mt-1.5 text-detail text-ink-soft">{signal.emptyMessage}</p>
            ) : (
              <>
                <p className="mt-1.5 text-detail font-semibold">
                  {signal.readings
                    .map((reading) => `${reading.label} ${reading.value} ${reading.unit}`)
                    .join(" · ")}
                </p>
                {signal.flag ? (
                  <p className="mt-1 text-xs font-bold text-amber">{signal.flag}</p>
                ) : null}
              </>
            )}
          </li>
        ))}
      </ul>

      {plan.lowConfidence ? (
        <p className="text-detail text-ink-soft">
          This report carried little marker data. Check these values against your original report
          before relying on the plan.
        </p>
      ) : null}
    </Card>
  );
}

export function PlanTargets({ plan }: { plan: MealPlan }) {
  const goalLabel =
    plan.goal === "weightLoss"
      ? "weight loss"
      : plan.goal === "weightGain"
        ? "weight gain"
        : "maintenance";

  return (
    <Card>
      <CardHeader className="mb-0 block text-center">
        <CardTitle>Daily nutrition targets</CardTitle>
        <CardDescription>Balanced for your markers and your {goalLabel} goal</CardDescription>
      </CardHeader>
      <MetricRow className="mt-2 text-center">
        <Metric label="Protein" value={`${plan.targets.proteinGrams}g`} />
        <Metric
          label="Net carbs"
          value={`${plan.targets.netCarbsRange[0]}–${plan.targets.netCarbsRange[1]}g`}
        />
        <Metric label="Fat" value={`${plan.targets.fatGrams}g`} />
      </MetricRow>
    </Card>
  );
}
