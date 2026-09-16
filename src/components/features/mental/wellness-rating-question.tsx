"use client";

import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import type { WellnessQuestion, WellnessRating } from "@/features/mental/wellness";

export function RatingQuestion({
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
    <fieldset className="grid gap-5 border-line border-b pb-8 last:border-b-0 last:pb-0">
      <legend id={legendId} className="grid gap-2">
        <span className="text-copy-sm font-[700]">{question.question}</span>
        {question.description ? (
          <span className="text-detail text-ink-soft">{question.description}</span>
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
            className="grid min-h-14 content-center gap-1 px-2 py-3"
          >
            <span className="text-copy-sm font-[700] tabular-nums">{rating}</span>
            <span className="text-caption leading-tight">{question.scale[rating - 1]}</span>
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </fieldset>
  );
}
