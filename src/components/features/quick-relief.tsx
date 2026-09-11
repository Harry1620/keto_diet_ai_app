"use client";

import {
  ArrowLeft,
  Check,
  Eye,
  Footprints,
  Heart,
  MessageCircle,
  Move,
  NotebookPen,
  PersonStanding,
  Target,
  Trees,
  Waves,
  Wind,
  Zap,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  ACTION_TYPE_LABELS,
  ACTIONS,
  BREATH_CYCLES,
  type BreathPattern,
  nextBreathPhase,
  type ReliefAction,
  type ReliefIcon,
  SITUATIONS,
  type SituationId,
} from "@/features/mental/relief";
import { cn } from "@/lib/utils";

const reliefIcons: Record<ReliefIcon, typeof Wind> = {
  breath: Wind,
  wave: Waves,
  spark: Zap,
  body: PersonStanding,
  ground: Trees,
  walk: Footprints,
  stretch: Move,
  eye: Eye,
  target: Target,
  notebook: NotebookPen,
  thought: MessageCircle,
  gratitude: Heart,
};

function ReliefIconMark({ icon }: { icon: ReliefIcon }) {
  const Icon = reliefIcons[icon];
  return (
    <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-leaf-soft text-leaf-deep">
      <Icon aria-hidden="true" className="size-[18px]" />
    </span>
  );
}

type BreathPhase = "ready" | "inhale" | "hold" | "exhale";
type BreathState = { phase: BreathPhase; remaining: number; cycle: number; done: boolean };

const READY_COUNT = 3;

function freshBreath(): BreathState {
  return { phase: "ready", remaining: READY_COUNT, cycle: 0, done: false };
}

/** One second of the exercise: count down, then move to the next phase. */
function advanceBreath(state: BreathState, pattern: BreathPattern): BreathState {
  if (state.done) return state;
  if (state.remaining > 1) return { ...state, remaining: state.remaining - 1 };

  if (state.phase === "ready")
    return { phase: "inhale", remaining: pattern.inhale, cycle: 0, done: false };

  const cycle = state.phase === "exhale" ? state.cycle + 1 : state.cycle;
  if (cycle >= BREATH_CYCLES) return { ...state, remaining: 0, cycle, done: true };

  const phase = nextBreathPhase(state.phase, pattern);
  return { phase, remaining: pattern[phase], cycle, done: false };
}

const breathCopy: Record<BreathPhase, string> = {
  ready: "Get ready",
  inhale: "Breathe in",
  hold: "Hold",
  exhale: "Breathe out",
};

function BreathingExercise({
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

function StepsGuide({ steps, onComplete }: { steps: string[]; onComplete: () => void }) {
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
            <p className="flex-1 text-[15px]">{step}</p>
            {index === current ? (
              <Button
                variant="quiet"
                type="button"
                className="min-h-9 px-3 py-1.5 text-[13px]"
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

function JournalPrompts({ prompts, onComplete }: { prompts: string[]; onComplete: () => void }) {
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

function ActiveExercise({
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

export function QuickRelief({ onExit }: { onExit: () => void }) {
  const [situationId, setSituationId] = useState<SituationId | null>(null);
  const [action, setAction] = useState<ReliefAction | null>(null);
  const [completed, setCompleted] = useState<string[]>([]);

  const situation = SITUATIONS.find((option) => option.id === situationId) ?? null;

  if (action)
    return (
      <ActiveExercise
        action={action}
        onBack={() => setAction(null)}
        onComplete={() => {
          setCompleted((previous) =>
            previous.includes(action.id) ? previous : [...previous, action.id],
          );
          setAction(null);
        }}
      />
    );

  if (situation)
    return (
      <div className="grid gap-5">
        <Button
          variant="secondary"
          type="button"
          className="justify-self-start"
          onClick={() => setSituationId(null)}
        >
          <ArrowLeft aria-hidden="true" className="size-4" />
          Change how you feel
        </Button>
        <div className="flex flex-wrap items-center gap-3">
          <Badge tone="ready">{situation.label}</Badge>
          <p className="text-sm text-ink-soft">Here is what tends to help.</p>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {ACTIONS[situation.id].map((option) => (
            <Card key={option.id} className="grid content-start gap-4">
              <div className="flex items-start justify-between gap-3">
                <ReliefIconMark icon={option.icon} />
                <Badge tone={completed.includes(option.id) ? "ready" : "quiet"}>
                  {completed.includes(option.id) ? "Done" : option.duration}
                </Badge>
              </div>
              <div>
                <h3 className="text-[17px] font-[700] tracking-[-0.025em]">{option.title}</h3>
                <p className="mt-1 text-sm text-ink-soft">{option.description}</p>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-bold text-ink-soft">
                  {ACTION_TYPE_LABELS[option.type]}
                </span>
                <Button type="button" onClick={() => setAction(option)}>
                  Start
                </Button>
              </div>
            </Card>
          ))}
        </div>
        <p className="text-sm text-ink-soft">
          These exercises support general wellbeing. They do not replace professional mental health
          support.
        </p>
      </div>
    );

  return (
    <div className="grid gap-5">
      <Button variant="secondary" type="button" className="justify-self-start" onClick={onExit}>
        <ArrowLeft aria-hidden="true" className="size-4" />
        Back to mental
      </Button>
      <Card>
        <CardHeader>
          <div>
            <CardTitle>How are you feeling right now?</CardTitle>
            <CardDescription>Pick the closest match to see exercises that help.</CardDescription>
          </div>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {SITUATIONS.map((option) => (
            <Card
              key={option.id}
              className="grid cursor-pointer content-start gap-2 bg-paper px-4 py-4 text-left hover:border-leaf hover:bg-leaf-soft"
              render={<button type="button" onClick={() => setSituationId(option.id)} />}
            >
              <ReliefIconMark icon={option.icon} />
              <span className="text-[15px] font-[700]">{option.label}</span>
              <span className="text-[13px] text-ink-soft">{option.description}</span>
            </Card>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
