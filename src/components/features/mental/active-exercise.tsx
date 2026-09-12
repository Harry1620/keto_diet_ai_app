"use client";

import { ArrowLeft } from "lucide-react";
import { BreathingExercise } from "@/components/features/mental/breathing-exercise";
import { JournalPrompts } from "@/components/features/mental/journal-prompts";
import { ReliefIconMark } from "@/components/features/mental/relief-icon";
import { StepsGuide } from "@/components/features/mental/steps-guide";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { ReliefAction } from "@/features/mental/relief";

/** Each action carries exactly one of a breath pattern, steps, or prompts. */
export function ActiveExercise({
  action,
  onBack,
  onComplete,
}: {
  action: ReliefAction;
  onBack: () => void;
  onComplete: () => void;
}) {
  return (
    <div className="grid gap-5">
      <Button variant="secondary" type="button" className="justify-self-start" onClick={onBack}>
        <ArrowLeft aria-hidden="true" className="size-4" />
        Back to exercises
      </Button>
      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <ReliefIconMark icon={action.icon} />
            <div>
              <CardTitle>{action.title}</CardTitle>
              <CardDescription>{action.description}</CardDescription>
            </div>
          </div>
          <Badge tone="quiet">{action.duration}</Badge>
        </CardHeader>
        <CardContent>
          {action.breathPattern ? (
            <BreathingExercise pattern={action.breathPattern} onComplete={onComplete} />
          ) : null}
          {action.steps ? <StepsGuide steps={action.steps} onComplete={onComplete} /> : null}
          {action.journalPrompts ? (
            <JournalPrompts prompts={action.journalPrompts} onComplete={onComplete} />
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
