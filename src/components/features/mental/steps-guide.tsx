"use client";

import { Check } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

export function StepsGuide({ steps, onComplete }: { steps: string[]; onComplete: () => void }) {
  const [done, setDone] = useState<boolean[]>(() => steps.map(() => false));
  const current = done.findIndex((complete) => !complete);

  if (current === -1) {
    return (
      <div className="grid justify-items-center gap-4 py-6 text-center">
        <span className="grid size-14 place-items-center rounded-full bg-leaf-soft text-leaf-deep">
          <Check aria-hidden="true" className="size-6" />
        </span>
        <p className="text-sm text-ink-soft">You worked through every step.</p>
        <Button type="button" onClick={onComplete}>
          Finish
        </Button>
      </div>
    );
  }

  const completed = done.filter(Boolean).length;

  return (
    <div className="grid gap-5">
      <div className="grid gap-2">
        <Progress value={(completed / steps.length) * 100} aria-label="Exercise steps completed" />
        <p className="text-xs text-ink-soft">
          {completed} of {steps.length} steps done
        </p>
      </div>
      <ol className="grid gap-2.5">
        {steps.map((step, index) => (
          <li
            key={step}
            className={cn(
              "flex items-center gap-3 rounded-sm border border-line px-4 py-3",
              index === current && "border-leaf bg-leaf-soft",
              done[index] && "text-ink-soft",
            )}
          >
            <span
              className={cn(
                "grid size-7 shrink-0 place-items-center rounded-full bg-surface-strong text-xs font-bold",
                done[index] && "bg-leaf text-white",
              )}
            >
              {done[index] ? <Check aria-hidden="true" className="size-3.5" /> : index + 1}
            </span>
            <p className="flex-1 text-copy-sm">{step}</p>
            {index === current ? (
              <Button
                variant="quiet"
                type="button"
                className="min-h-9 px-3 py-1.5 text-detail"
                onClick={() =>
                  setDone((previous) => previous.map((value, i) => (i === index ? true : value)))
                }
              >
                Done
              </Button>
            ) : null}
          </li>
        ))}
      </ol>
    </div>
  );
}
