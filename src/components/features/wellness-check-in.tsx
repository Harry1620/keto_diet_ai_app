"use client";

import { ArrowLeft } from "lucide-react";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  emptyCheckIn,
  generateInsights,
  type HealthInputs,
  validateCheckIn,
  WELLNESS_QUESTIONS,
  WELLNESS_STEPS,
  type WellnessCheckIn,
  type WellnessInsights,
  type WellnessQuestion,
  type WellnessRating,
} from "@/features/mental/wellness";

const LAB_FIELDS: { field: keyof HealthInputs; label: string; step?: string; example: string }[] = [
  { field: "vitaminB12", label: "Vitamin B12 (pg/mL)", example: "500" },
  { field: "vitaminD", label: "Vitamin D (ng/mL)", example: "40" },
  { field: "ferritin", label: "Ferritin (ng/mL)", example: "100" },
  { field: "tsh", label: "TSH (mIU/L)", step: "0.01", example: "2.5" },
  { field: "crp", label: "CRP (mg/L)", step: "0.1", example: "1.0" },
];

function RatingQuestion({
  question,
  value,
  onChange,
}: {
  question: WellnessQuestion;
  value: WellnessRating | null;
  onChange: (rating: WellnessRating) => void;
}) {
  const legendId = `${question.id}-label`;
  return (
    <fieldset className="grid gap-3 border-line border-b pb-6 last:border-b-0 last:pb-0">
      <legend id={legendId} className="grid gap-1">
        <span className="text-[15px] font-[700]">{question.question}</span>
        {question.description ? (
          <span className="text-[13px] text-ink-soft">{question.description}</span>
        ) : null}
      </legend>
      <ToggleGroup
        aria-labelledby={legendId}
        value={value === null ? [] : [String(value)]}
        onValueChange={(values) => {
          const next = values[0];
          if (next !== undefined) onChange(Number(next) as WellnessRating);
        }}
      >
        {([1, 2, 3, 4, 5] as WellnessRating[]).map((rating) => (
          <ToggleGroupItem
            key={rating}
            type="button"
            value={String(rating)}
            aria-label={`${question.label}: ${rating} of 5, ${question.scale[rating - 1]}`}
            className="grid content-center gap-1 px-1 py-2"
          >
            <span className="text-[15px] font-[700] tabular-nums">{rating}</span>
            <span className="text-[11px] leading-tight">{question.scale[rating - 1]}</span>
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </fieldset>
  );
}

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
          <li key={item} className="flex gap-2 text-[15px]">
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

function InsightsView({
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
            <strong className="font-display text-[clamp(1.8rem,4vw,3.3rem)] font-[760] tabular-nums leading-none tracking-[-0.04em]">
              {insights.overallScore}
            </strong>
            <span className="text-sm text-ink-soft">out of 100</span>
          </div>
          <Progress value={insights.overallScore} aria-label="Overall wellness score" />
          <p className="text-[15px]">{insights.summary}</p>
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

export function WellnessCheckInForm({ onExit }: { onExit: () => void }) {
  const [checkIn, setCheckIn] = useState<WellnessCheckIn>(emptyCheckIn);
  const [stepIndex, setStepIndex] = useState(0);
  const [showLabs, setShowLabs] = useState(false);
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
    setShowLabs(false);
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
          <CardContent className="grid gap-6">
            <Label htmlFor="calm-helpers">
              What helped you feel calm or okay this week?
              <Textarea
                id="calm-helpers"
                className="min-h-[84px]"
                placeholder="Morning walks, talking to a friend, music."
                value={checkIn.openEnded.calmHelpers}
                onChange={(event) =>
                  setCheckIn((previous) => ({
                    ...previous,
                    openEnded: { ...previous.openEnded, calmHelpers: event.target.value },
                  }))
                }
              />
            </Label>
            <Label htmlFor="week-description">
              One line to describe your week
              <Input
                id="week-description"
                placeholder="Productive but tiring."
                value={checkIn.openEnded.weekDescription}
                onChange={(event) =>
                  setCheckIn((previous) => ({
                    ...previous,
                    openEnded: { ...previous.openEnded, weekDescription: event.target.value },
                  }))
                }
              />
            </Label>
            <Label htmlFor="mental-unloading">
              Anything else you want to get out of your head
              <Textarea
                id="mental-unloading"
                className="min-h-[150px]"
                placeholder="Write freely. This stays in your browser."
                value={checkIn.openEnded.mentalUnloading}
                onChange={(event) =>
                  setCheckIn((previous) => ({
                    ...previous,
                    openEnded: { ...previous.openEnded, mentalUnloading: event.target.value },
                  }))
                }
              />
            </Label>
            <Label htmlFor="books-genres">
              Books or genres you enjoy
              <Input
                id="books-genres"
                placeholder="Self-help, fiction, science writing."
                value={checkIn.openEnded.booksGenres}
                onChange={(event) =>
                  setCheckIn((previous) => ({
                    ...previous,
                    openEnded: { ...previous.openEnded, booksGenres: event.target.value },
                  }))
                }
              />
            </Label>

            <div className="grid gap-4 border-line border-t pt-5">
              <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
                <div>
                  <p className="text-[15px] font-[700]">Recent lab values</p>
                  <p className="text-[13px] text-ink-soft">
                    Optional. Shared only to add context to your suggestions.
                  </p>
                </div>
                <Button
                  variant="quiet"
                  type="button"
                  aria-expanded={showLabs}
                  onClick={() => setShowLabs(!showLabs)}
                >
                  {showLabs ? "Hide lab values" : "Add lab values"}
                </Button>
              </div>
              {showLabs ? (
                <div className="grid gap-4 sm:grid-cols-2">
                  {LAB_FIELDS.map((lab) => (
                    <Label key={lab.field} htmlFor={lab.field}>
                      {lab.label}
                      <Input
                        id={lab.field}
                        type="number"
                        step={lab.step}
                        min="0"
                        placeholder={lab.example}
                        value={checkIn.healthInputs[lab.field] ?? ""}
                        onChange={(event) => {
                          const raw = event.target.value;
                          const parsed = raw === "" ? null : Number.parseFloat(raw);
                          setCheckIn((previous) => ({
                            ...previous,
                            healthInputs: {
                              ...previous.healthInputs,
                              [lab.field]: parsed === null || Number.isNaN(parsed) ? null : parsed,
                            },
                          }));
                        }}
                      />
                    </Label>
                  ))}
                </div>
              ) : null}
            </div>
          </CardContent>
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
