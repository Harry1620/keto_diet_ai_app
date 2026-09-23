"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { HealthInputs, OpenEndedResponses } from "@/features/mental/wellness";

const LAB_FIELDS: { field: keyof HealthInputs; label: string; step?: string; example: string }[] = [
  { field: "vitaminB12", label: "Vitamin B12 (pg/mL)", step: "0.1", example: "500" },
  { field: "vitaminD", label: "Vitamin D (ng/mL)", step: "0.1", example: "40" },
  { field: "ferritin", label: "Ferritin (ng/mL)", step: "0.1", example: "100" },
  { field: "tsh", label: "TSH (mIU/L)", step: "0.01", example: "2.5" },
  { field: "crp", label: "CRP (mg/L)", step: "0.1", example: "1.0" },
];

const OPEN_ENDED_FIELDS: {
  field: keyof OpenEndedResponses;
  id: string;
  label: string;
  placeholder: string;
  description?: string;
  rows?: "short" | "tall";
}[] = [
  {
    field: "calmHelpers",
    id: "calm-helpers",
    label: "What helped you feel calm or okay this week?",
    placeholder: "Morning walks, talking to a friend, music.",
    rows: "short",
  },
  {
    field: "weekDescription",
    id: "week-description",
    label: "One line to describe your week",
    placeholder: "Productive but tiring.",
  },
  {
    field: "mentalUnloading",
    id: "mental-unloading",
    label: "Anything else you want to get out of your head",
    placeholder: "Write freely. This stays in your browser.",
    rows: "tall",
  },
  {
    field: "booksGenres",
    id: "books-genres",
    label: "Books or genres you enjoy",
    placeholder: "Self-help, fiction, science writing.",
  },
];

/** Every field on this step may stay empty; answers only sharpen the suggestions. */
export function OptionalStep({
  openEnded,
  healthInputs,
  onOpenEndedChange,
  onHealthInputChange,
}: {
  openEnded: OpenEndedResponses;
  healthInputs: HealthInputs;
  onOpenEndedChange: (field: keyof OpenEndedResponses, value: string) => void;
  onHealthInputChange: (field: keyof HealthInputs, value: number | null) => void;
}) {
  // A restored draft with lab values opens the panel so those values stay visible.
  const [showLabs, setShowLabs] = useState(() =>
    Object.values(healthInputs).some((value) => value !== null),
  );

  return (
    <CardContent className="grid gap-6">
      {OPEN_ENDED_FIELDS.map((entry) => (
        <Label key={entry.field} htmlFor={entry.id}>
          {entry.label}
          {entry.rows ? (
            <Textarea
              id={entry.id}
              className={entry.rows === "tall" ? "min-h-[150px]" : "min-h-[84px]"}
              placeholder={entry.placeholder}
              value={openEnded[entry.field]}
              onChange={(event) => onOpenEndedChange(entry.field, event.target.value)}
            />
          ) : (
            <Input
              id={entry.id}
              placeholder={entry.placeholder}
              value={openEnded[entry.field]}
              onChange={(event) => onOpenEndedChange(entry.field, event.target.value)}
            />
          )}
        </Label>
      ))}

      <div className="grid gap-4 border-line border-t pt-5">
        <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <p className="text-copy-sm font-[700]">Recent lab values</p>
            <p className="text-detail text-ink-soft">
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
                  value={healthInputs[lab.field] ?? ""}
                  onChange={(event) => {
                    const raw = event.target.value;
                    const parsed = raw === "" ? Number.NaN : Number.parseFloat(raw);
                    onHealthInputChange(lab.field, Number.isNaN(parsed) ? null : parsed);
                  }}
                />
              </Label>
            ))}
          </div>
        ) : null}
      </div>
    </CardContent>
  );
}
