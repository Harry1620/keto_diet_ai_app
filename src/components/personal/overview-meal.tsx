"use client";

import { Salad } from "lucide-react";
import Link from "next/link";
import { Pie, PieChart } from "recharts";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { type ChartConfig, ChartContainer } from "@/components/ui/chart";

const chartConfig = {
  carbs: { label: "Carbs", color: "var(--rose)" },
  protein: { label: "Protein", color: "var(--indigo)" },
  fat: { label: "Fat", color: "var(--amber)" },
} satisfies ChartConfig;

const sampleMacros = [
  { name: "carbs", label: "Carbs", grams: 18, calories: 72, fill: "var(--color-carbs)" },
  { name: "protein", label: "Protein", grams: 26, calories: 104, fill: "var(--color-protein)" },
  { name: "fat", label: "Fat", grams: 28, calories: 252, fill: "var(--color-fat)" },
];
const totalCalories = sampleMacros.reduce((total, macro) => total + macro.calories, 0);

export function OverviewMeal() {
  return (
    <Card
      render={<Link href="/personal/meals" aria-label="View lunch in Meals" />}
      className="flex min-w-0 flex-col transition-colors hover:border-leaf"
    >
      <CardHeader className="items-start gap-2">
        <div className="min-w-0">
          <CardTitle className="flex items-center gap-2 text-base">
            <Salad size={18} className="shrink-0 text-leaf" aria-hidden="true" />
            Lunch
          </CardTitle>
          <CardDescription>Palak paneer bowl</CardDescription>
        </div>
        <Badge render={<time dateTime="13:00" />}>13:00</Badge>
      </CardHeader>
      <CardContent className="grid gap-4">
        <div className="relative mx-auto size-32">
          <ChartContainer config={chartConfig} className="size-full" aria-hidden="true">
            <PieChart accessibilityLayer={false}>
              <Pie
                data={sampleMacros}
                dataKey="calories"
                nameKey="name"
                innerRadius="68%"
                outerRadius="95%"
                paddingAngle={4}
                stroke="none"
                isAnimationActive={false}
              />
            </PieChart>
          </ChartContainer>
          <p className="pointer-events-none absolute inset-0 grid content-center text-center">
            <strong className="text-2xl tabular-nums">{totalCalories}</strong>
            <span className="text-xs text-ink-soft">kcal</span>
          </p>
        </div>
        <dl className="grid gap-2 text-sm">
          {sampleMacros.map((macro) => (
            <div key={macro.name} className="flex justify-between gap-4">
              <dt className="text-ink-soft">{macro.label}</dt>
              <dd className="font-semibold tabular-nums">{macro.grams}g</dd>
            </div>
          ))}
        </dl>
      </CardContent>
      <CardFooter className="mt-auto pt-5 text-xs text-ink-soft">Leafy greens & seeds</CardFooter>
    </Card>
  );
}
