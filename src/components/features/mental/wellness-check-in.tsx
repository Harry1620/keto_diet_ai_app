"use client";

import { ArrowLeft } from "lucide-react";
import { useState } from "react";
import { InsightsView } from "@/components/features/mental/wellness-insights";
import { OptionalStep } from "@/components/features/mental/wellness-optional-step";
import { RatingQuestion } from "@/components/features/mental/wellness-rating-question";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import {
  emptyCheckIn,
  generateInsights,
  type HealthInputs,
  type OpenEndedResponses,
  validateCheckIn,
  WELLNESS_QUESTIONS,
  WELLNESS_STEPS,
  type WellnessCheckIn,
  type WellnessInsights,
  type WellnessQuestion,
  type WellnessRating,
} from "@/features/mental/wellness";

/** Four steps of questions, then the insights built from them. */
export function WellnessCheckInForm({ onExit }: { onExit: () => void }) {
  const [checkIn, setCheckIn] = useState<WellnessCheckIn>(emptyCheckIn);
  const [stepIndex, setStepIndex] = useState(0);
  const [insights, setInsights] = useState<WellnessInsights | null>(null);
  const [error, setError] = useState("");

  const step = WELLNESS_STEPS[stepIndex];
  const stepQuestions = WELLNESS_QUESTIONS.filter((question) => question.section === step.id);

  const rate = (question: WellnessQuestion, rating: WellnessRating) => {
    setError("");
    setCheckIn((previous) => ({
      ...previous,
      [question.section]: { ...previous[question.section], [question.field]: rating },
    }));
  };

  const ratingOf = (question: WellnessQuestion) =>
    (checkIn[question.section] as Record<string, WellnessRating | null>)[question.field];

  const canContinue = stepQuestions.every((question) => ratingOf(question) !== null);

  const reset = () => {
    setCheckIn(emptyCheckIn());
    setStepIndex(0);
    setInsights(null);
    setError("");
  };

  if (insights) return <InsightsView insights={insights} onRestart={reset} onExit={onExit} />;

  const submit = () => {
    const validation = validateCheckIn(checkIn);
    if (!validation.valid) {
      setError(validation.errors.join(". "));
      return;
    }
    setInsights(generateInsights({ ...checkIn, date: new Date().toISOString() }));
  };

  return (
    <div className="grid gap-5">
      <Button
        variant="secondary"
        type="button"
        className="justify-self-start"
        onClick={() => (stepIndex === 0 ? onExit() : setStepIndex(stepIndex - 1))}
      >
        <ArrowLeft aria-hidden="true" className="size-4" />
        {stepIndex === 0 ? "Back to mental" : "Previous step"}
      </Button>

      <Card
        className="grid gap-6"
        render={
          <form
            onSubmit={(event) => {
              event.preventDefault();
              if (stepIndex < WELLNESS_STEPS.length - 1) setStepIndex(stepIndex + 1);
              else submit();
            }}
          />
        }
      >
        <CardHeader>
          <div>
            <CardTitle>{step.title}</CardTitle>
            <CardDescription>{step.description}</CardDescription>
          </div>
          <Badge tone="quiet">
            Step {stepIndex + 1} of {WELLNESS_STEPS.length}
          </Badge>
        </CardHeader>

        <Progress
          value={((stepIndex + 1) / WELLNESS_STEPS.length) * 100}
          aria-label="Check-in progress"
        />

        {step.id === "optional" ? (
          <OptionalStep
            openEnded={checkIn.openEnded}
            healthInputs={checkIn.healthInputs}
            onOpenEndedChange={(field: keyof OpenEndedResponses, value: string) =>
              setCheckIn((previous) => ({
                ...previous,
                openEnded: { ...previous.openEnded, [field]: value },
              }))
            }
            onHealthInputChange={(field: keyof HealthInputs, value: number | null) =>
              setCheckIn((previous) => ({
                ...previous,
                healthInputs: { ...previous.healthInputs, [field]: value },
              }))
            }
          />
        ) : (
          <CardContent className="grid gap-6">
            {stepQuestions.map((question) => (
              <RatingQuestion
                key={question.id}
                question={question}
                value={ratingOf(question)}
                onChange={(rating) => rate(question, rating)}
              />
            ))}
          </CardContent>
        )}

        <div className="flex flex-col items-stretch justify-between gap-4 sm:flex-row sm:items-center">
          <p aria-live="polite" className="text-xs text-ink-soft">
            {error || "Your answers stay in this browser. Nothing is sent anywhere."}
          </p>
          <Button className="dark:text-paper" type="submit" disabled={!canContinue}>
            {stepIndex === WELLNESS_STEPS.length - 1 ? "See my insights" : "Continue"}
          </Button>
        </div>
      </Card>
    </div>
  );
}
