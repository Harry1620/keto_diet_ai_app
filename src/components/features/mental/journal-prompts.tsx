"use client";

import { Check } from "lucide-react";
import { useId, useState } from "react";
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
  const remaining = answers.filter((answer) => !answer.trim()).length;
  const hintId = useId();

  return (
    <div className="grid gap-5">
      <ToggleGroup
        aria-label="Journal prompts"
        className="inline-grid auto-cols-[3.25rem] grid-flow-col grid-cols-none justify-start"
        value={[String(current)]}
        onValueChange={(values) => {
          const next = values[0];
          if (next !== undefined) setCurrent(Number(next));
        }}
      >
        {prompts.map((prompt, index) => {
          const answered = answers[index].trim().length > 0;
          return (
            <ToggleGroupItem
              key={prompt}
              type="button"
              value={String(index)}
              aria-label={`Prompt ${index + 1} of ${prompts.length}${answered ? ", answered" : ""}`}
              className={cn("gap-1 text-sm font-bold", answered && "border-leaf text-leaf-deep")}
            >
              {index + 1}
              {answered ? <Check aria-hidden="true" className="size-3.5" /> : null}
            </ToggleGroupItem>
          );
        })}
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
        <div className="grid gap-1 text-xs text-ink-soft">
          <p>Nothing you write here is saved or sent. It disappears when you leave the exercise.</p>
          {current === prompts.length - 1 && !complete ? (
            <p id={hintId}>
              Answer every prompt to finish. {remaining} of {prompts.length} still empty.
            </p>
          ) : null}
        </div>
        {current < prompts.length - 1 ? (
          <Button type="button" onClick={() => setCurrent(current + 1)}>
            Next prompt
          </Button>
        ) : (
          <Button
            type="button"
            disabled={!complete}
            aria-describedby={complete ? undefined : hintId}
            onClick={onComplete}
          >
            Complete
          </Button>
        )}
      </div>
    </div>
  );
}
