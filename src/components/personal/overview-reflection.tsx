"use client";

import { Brain } from "lucide-react";
import Link from "next/link";
import { localDay, useReflection } from "@/components/providers/reflection-provider";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export function OverviewReflection() {
  const { entry } = useReflection();
  const today = entry?.date === localDay() ? entry : null;

  return (
    <Card
      render={<Link href="/personal/mental" aria-label="View daily reflection in Mental" />}
      className="flex min-w-0 flex-col transition-colors hover:border-leaf"
    >
      <CardHeader className="items-start gap-2">
        <div className="min-w-0">
          <CardTitle className="flex items-center gap-2 text-base">
            <Brain size={18} className="shrink-0 text-indigo" aria-hidden="true" />
            <span>Two-minute reflection</span>
          </CardTitle>
          <CardDescription>{today ? "Today's saved note" : "A thought for today"}</CardDescription>
        </div>
        <Badge render={<time dateTime="20:30" />}>20:30</Badge>
      </CardHeader>
      <CardContent>
        <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-ink-soft">
          {today?.body ??
            "You don’t have to do everything today. Give yourself room for one small, kind step."}
        </p>
      </CardContent>
    </Card>
  );
}
