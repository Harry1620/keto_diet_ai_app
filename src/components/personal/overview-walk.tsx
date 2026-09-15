"use client";

import { Activity } from "lucide-react";
import Link from "next/link";
import { CartesianGrid, Line, LineChart, XAxis } from "recharts";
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

const chartPoints = [
  { day: "Mon", minutes: 20 },
  { day: "Tue", minutes: 30 },
  { day: "Wed", minutes: 15 },
  { day: "Thu", minutes: 35 },
  { day: "Fri", minutes: 25 },
  { day: "Sat", minutes: 45 },
  { day: "Sun", minutes: 30 },
];
const averageMinutes = Math.round(
  chartPoints.reduce((total, point) => total + point.minutes, 0) / chartPoints.length,
);
const chartConfig = { minutes: { label: "Minutes", color: "var(--leaf)" } } satisfies ChartConfig;

export function OverviewWalk() {
  return (
    <Card
      render={<Link href="/personal/sports" aria-label="View activity in Sports" />}
      className="flex min-w-0 flex-col transition-colors hover:border-leaf"
    >
      <CardHeader className="items-start gap-2">
        <div className="min-w-0">
          <CardTitle className="flex items-center gap-2 text-base">
            <Activity size={18} className="shrink-0 text-leaf" aria-hidden="true" />
            Light walk
          </CardTitle>
          <CardDescription>Post-lunch stroll</CardDescription>
        </div>
        <Badge render={<time dateTime="14:00" />}>14:00</Badge>
      </CardHeader>
      <CardContent>
        <figure>
          <figcaption className="mb-4 flex flex-wrap justify-between gap-2 text-xs text-ink-soft">
            <span>Weekly walking</span>
            <span className="font-semibold text-leaf-deep">{averageMinutes}m avg</span>
          </figcaption>
          <ChartContainer config={chartConfig} className="h-36 w-full" aria-hidden="true">
            <LineChart
              data={chartPoints}
              accessibilityLayer={false}
              margin={{ left: 8, right: 8, top: 8 }}
            >
              <CartesianGrid vertical={false} />
              <XAxis
                dataKey="day"
                interval="preserveStartEnd"
                tickLine={false}
                axisLine={false}
                tickMargin={8}
                minTickGap={8}
              />
              <Line
                dataKey="minutes"
                type="linear"
                stroke="var(--color-minutes)"
                strokeWidth={2}
                dot={{ fill: "var(--color-minutes)", r: 3 }}
                isAnimationActive={false}
              />
            </LineChart>
          </ChartContainer>
          <p className="sr-only">
            {chartPoints.map((point) => `${point.day}: ${point.minutes} minutes`).join(", ")}
          </p>
        </figure>
      </CardContent>
      <CardFooter className="mt-auto pt-5 text-xs text-ink-soft">
        Seven-day total: 200 minutes
      </CardFooter>
    </Card>
  );
}
