"use client";

import { Check } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  advanceBreath,
  BREATH_CYCLES,
  type BreathPattern,
  type BreathPhase,
  type BreathState,
  freshBreath,
} from "@/features/mental/relief";
import { cn } from "@/lib/utils";

const breathCopy: Record<BreathPhase, string> = {
  ready: "Get ready",
  inhale: "Breathe in",
  hold: "Hold",
  exhale: "Breathe out",
};

export function BreathingExercise({
  pattern,
  onComplete,
}: {
  pattern: BreathPattern;
  onComplete: () => void;
}) {
  const [state, setState] = useState<BreathState>(freshBreath);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => {
      setState((previous) => {
        const next = advanceBreath(previous, pattern);
        if (next.done) setRunning(false);
        return next;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [running, pattern]);

  if (state.done) {
    return (
      <div className="grid justify-items-center gap-4 py-6 text-center">
        <span className="grid size-[120px] place-items-center rounded-full bg-leaf-soft text-leaf-deep">
          <Check aria-hidden="true" className="size-10" />
        </span>
        <p className="text-xl tracking-[-0.025em]">Nicely done</p>
        <p className="text-sm text-ink-soft">You finished {BREATH_CYCLES} breathing cycles.</p>
        <div className="flex flex-col gap-2.5 sm:flex-row">
          <Button
            variant="secondary"
            type="button"
            onClick={() => {
              setState(freshBreath());
              setRunning(true);
            }}
          >
            Do it again
          </Button>
          <Button type="button" onClick={onComplete}>
            Done
          </Button>
        </div>
      </div>
    );
  }

  const scale =
    state.phase === "inhale" ? "scale-115" : state.phase === "exhale" ? "scale-90" : "scale-100";

  return (
    <div className="grid justify-items-center gap-4 py-6 text-center">
      <div
        className={cn(
          "grid size-[120px] place-items-center rounded-full bg-leaf-soft text-leaf-deep transition-transform duration-1000 ease-in-out",
          scale,
        )}
      >
        <span className="font-display text-[2.6rem] font-[720] tabular-nums leading-none">
          {state.remaining}
        </span>
      </div>
      <p aria-live="polite" className="text-xl tracking-[-0.025em]">
        {breathCopy[state.phase]}
      </p>
      <p className="text-sm text-ink-soft">
        Cycle {Math.min(state.cycle + 1, BREATH_CYCLES)} of {BREATH_CYCLES}
      </p>
      {running ? (
        <Button
          variant="secondary"
          type="button"
          onClick={() => {
            setRunning(false);
            setState(freshBreath());
          }}
        >
          Stop
        </Button>
      ) : (
        <Button type="button" onClick={() => setRunning(true)}>
          Start
        </Button>
      )}
    </div>
  );
}
