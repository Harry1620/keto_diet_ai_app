"use client";

import { ArrowLeft } from "lucide-react";
import { useEffect, useState } from "react";
import { InsightsView } from "@/components/features/mental/wellness-insights";
import { OptionalStep } from "@/components/features/mental/wellness-optional-step";
import { RatingQuestion } from "@/components/features/mental/wellness-rating-question";
import { useReflection } from "@/components/providers/reflection-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import {
  emptyCheckIn,
  generateInsights,
  type HealthInputs,
  type OpenEndedResponses,
  restoreCheckIn,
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
  // The draft holds mental health answers and lab values, so it lives in this tab only:
  // it survives a reload and goes when the tab closes. The key is per account so a
  // shared tab does not show one person's answers to another. Insights clear it.
  const { scope } = useReflection();
  const draftKey = scope ? `nourish:wellness-check-in:${scope}` : null;
  const [restoredKey, setRestoredKey] = useState<string | null>(null);

  useEffect(() => {
    if (!draftKey) return;
    try {
      const stored = JSON.parse(sessionStorage.getItem(draftKey) || "null");
      if (stored) {
        setCheckIn(restoreCheckIn(stored.checkIn));
        const savedStep = Number(stored.stepIndex);
        if (Number.isInteger(savedStep) && savedStep >= 0 && savedStep < WELLNESS_STEPS.length) {
          setStepIndex(savedStep);
        }
      }
    } catch {
      // Without storage the check-in still works; it just will not survive a reload.
    }
    setRestoredKey(draftKey);
  }, [draftKey]);

  useEffect(() => {
    // Wait for the restore above so an empty first render cannot overwrite a saved draft.
    if (!draftKey || restoredKey !== draftKey) return;
    try {
      if (insights) sessionStorage.removeItem(draftKey);
      else sessionStorage.setItem(draftKey, JSON.stringify({ checkIn, stepIndex }));
    } catch {
      // Storage full or blocked. The in-memory answers are unaffected.
    }
  }, [checkIn, stepIndex, insights, draftKey, restoredKey]);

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
            noValidate
            onSubmit={(event) => {
              event.preventDefault();
              // The browser's own validation bubble is easy to miss, so report
              // the first invalid field in the page and move focus to it.
              const invalid = event.currentTarget.querySelector<HTMLInputElement>(
                ":is(input, textarea, select):invalid",
              );
              if (invalid) {
                const label = invalid.labels?.[0]?.firstChild?.textContent?.trim();
                setError(`${label ? `${label}: ` : ""}${invalid.validationMessage}`);
                invalid.focus();
                return;
              }
              setError("");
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
            onHealthInputChange={(field: keyof HealthInputs, value: number | null) => {
              setError("");
              setCheckIn((previous) => ({
                ...previous,
                healthInputs: { ...previous.healthInputs, [field]: value },
              }));
            }}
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
          <p
            aria-live="polite"
            className={error ? "text-xs font-semibold text-danger" : "text-xs text-ink-soft"}
          >
            {error ||
              "Your answers stay in this browser tab until you see your insights or close it. Nothing is sent anywhere."}
          </p>
          <Button className="dark:text-paper" type="submit" disabled={!canContinue}>
            {stepIndex === WELLNESS_STEPS.length - 1 ? "See my insights" : "Continue"}
          </Button>
        </div>
      </Card>
    </div>
  );
}
