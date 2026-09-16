"use client";

import { ArrowLeft } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import type { WellnessInsights } from "@/features/mental/wellness";

function InsightList({ title, items, marker }: { title: string; items: string[]; marker: string }) {
  if (items.length === 0) return null;
  return (
    <Card className="grid content-start gap-4">
      <CardHeader className="mb-0">
        <CardTitle className="text-[17px]">{title}</CardTitle>
        <Badge tone="quiet">{items.length}</Badge>
      </CardHeader>
      <ul className="grid gap-2.5">
        {items.map((item) => (
          <li key={item} className="flex gap-2 text-copy-sm">
            <span aria-hidden="true" className="text-ink-soft">
              {marker}
            </span>
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </Card>
  );
}

export function InsightsView({
  insights,
  onRestart,
  onExit,
}: {
  insights: WellnessInsights;
  onRestart: () => void;
  onExit: () => void;
}) {
  return (
    <div className="grid gap-5">
      <Button variant="secondary" type="button" className="justify-self-start" onClick={onExit}>
        <ArrowLeft aria-hidden="true" className="size-4" />
        Back to mental
      </Button>
      <Card>
        <CardHeader>
          <div>
            <CardTitle>Your weekly insights</CardTitle>
            <CardDescription>Built from the answers you just gave.</CardDescription>
          </div>
        </CardHeader>
        <CardContent className="grid gap-4">
          <div className="flex items-baseline gap-3">
            <strong className="font-display text-[clamp(1.8rem,4vw,3.3rem)] font-metric tabular-nums leading-none tracking-display">
              {insights.overallScore}
            </strong>
            <span className="text-sm text-ink-soft">out of 100</span>
          </div>
          <Progress value={insights.overallScore} aria-label="Overall wellness score" />
          <p className="text-copy-sm">{insights.summary}</p>
        </CardContent>
      </Card>
      <div className="grid gap-4 lg:grid-cols-3">
        <InsightList title="Strengths" items={insights.strengths} marker="+" />
        <InsightList title="Areas for attention" items={insights.areasForAttention} marker="•" />
        <InsightList title="Suggestions" items={insights.recommendations} marker="→" />
      </div>
      <div className="flex flex-col items-stretch justify-between gap-4 sm:flex-row sm:items-center">
        <p className="text-sm text-ink-soft">
          This check-in supports self-awareness. It does not diagnose or treat any condition. If you
          are struggling, please talk to a mental health professional.
        </p>
        <Button type="button" onClick={onRestart}>
          Take another check-in
        </Button>
      </div>
    </div>
  );
}
