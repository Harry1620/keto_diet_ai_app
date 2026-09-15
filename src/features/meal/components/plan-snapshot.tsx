"use client";

import type { MealPlan } from "@convex/meals/lib/week";
import { Pie, PieChart } from "recharts";
import { Badge } from "@/components/ui/badge";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { type ChartConfig, ChartContainer } from "@/components/ui/chart";
import { Metric, MetricRow } from "@/components/ui/metric";
import { cn } from "@/lib/utils";

const chartConfig = {
  protein: { label: "Protein", color: "var(--indigo)" },
  fat: { label: "Fat", color: "var(--amber)" },
  carbs: { label: "Carbs", color: "var(--rose)" },
} satisfies ChartConfig;

export function PlanSnapshot({ plan }: { plan: MealPlan }) {
  const macros = [
    { name: "protein", label: "Protein", percent: plan.macroSplit.protein },
    { name: "fat", label: "Fat", percent: plan.macroSplit.fat },
    { name: "carbs", label: "Carbs", percent: plan.macroSplit.carbs },
  ].map((macro) => ({ ...macro, fill: `var(--color-${macro.name})` }));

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
        <div className="flex items-center gap-4">
          <div className="relative size-[112px] shrink-0">
            <ChartContainer config={chartConfig} className="size-full" aria-hidden="true">
              <PieChart accessibilityLayer={false}>
                <Pie
                  data={macros}
                  dataKey="percent"
                  nameKey="name"
                  innerRadius="68%"
                  outerRadius="95%"
                  paddingAngle={4}
                  stroke="none"
                  isAnimationActive={false}
                />
              </PieChart>
            </ChartContainer>
            <p className="pointer-events-none absolute inset-0 grid content-center text-center text-caption font-bold leading-tight">
              100%
              <span className="text-ink-soft">MACROS</span>
            </p>
          </div>
          <dl className="grid gap-1.5 text-detail">
            {macros.map((macro) => (
              <div key={macro.name} className="flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className="size-2.5 shrink-0 rounded-xs"
                  style={{ background: macro.fill }}
                />
                <dt className="text-ink-soft">{macro.label}</dt>
                <dd className="font-semibold tabular-nums">{macro.percent}%</dd>
              </div>
            ))}
          </dl>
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
