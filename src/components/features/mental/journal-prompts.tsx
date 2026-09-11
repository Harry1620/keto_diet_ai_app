"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { cn } from "@/lib/utils";

export function JournalPrompts({
  prompts,
  onComplete,
}: {
  prompts: string[];
  onComplete: () => void;
}) {
  const [answers, setAnswers] = useState<string[]>(() => prompts.map(() => ""));
  const [current, setCurrent] = useState(0);
  const complete = answers.every((answer) => answer.trim().length > 0);

  return (
    <div className="grid gap-5">
      <ToggleGroup
        aria-label="Journal prompts"
        className="inline-grid auto-cols-[2.75rem] grid-flow-col grid-cols-none justify-start"
        value={[String(current)]}
        onValueChange={(values) => {
          const next = values[0];
          if (next !== undefined) setCurrent(Number(next));
        }}
      >
        {prompts.map((prompt, index) => (
          <ToggleGroupItem
            key={prompt}
            type="button"
            value={String(index)}
            aria-label={`Prompt ${index + 1} of ${prompts.length}`}
            className={cn(
              "text-sm font-bold",
              answers[index].trim() && "border-leaf text-leaf-deep",
            )}
          >
            {index + 1}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      <Label htmlFor="journal-answer">
        {prompts[current]}
        <Textarea
          id="journal-answer"
          value={answers[current]}
          placeholder="Write your thoughts."
          onChange={(event) => {
            const value = event.target.value;
            setAnswers((previous) => previous.map((answer, i) => (i === current ? value : answer)));
          }}
        />
      </Label>
      <div className="flex flex-col items-stretch justify-between gap-4 sm:flex-row sm:items-center">
        <p className="text-xs text-ink-soft">
          Nothing you write here is saved or sent. It disappears when you leave the exercise.
        </p>
        {current < prompts.length - 1 ? (
          <Button type="button" onClick={() => setCurrent(current + 1)}>
            Next prompt
          </Button>
        ) : (
          <Button type="button" disabled={!complete} onClick={onComplete}>
            Complete
          </Button>
        )}
      </div>
    </div>
  );
}
