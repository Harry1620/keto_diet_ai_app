"use client";

import { ArrowLeft } from "lucide-react";
import { useState } from "react";
import { ActiveExercise } from "@/components/features/mental/active-exercise";
import { ReliefIconMark } from "@/components/features/mental/relief-icon";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  ACTION_TYPE_LABELS,
  ACTIONS,
  type ReliefAction,
  SITUATIONS,
  type SituationId,
} from "@/features/mental/relief";

function SituationPicker({
  onExit,
  onSelect,
}: {
  onExit: () => void;
  onSelect: (id: SituationId) => void;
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
            <CardTitle>How are you feeling right now?</CardTitle>
            <CardDescription>Pick the closest match to see exercises that help.</CardDescription>
          </div>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {SITUATIONS.map((option) => (
            <Card
              key={option.id}
              className="grid cursor-pointer content-start gap-2 bg-paper px-4 py-4 text-left hover:border-leaf hover:bg-leaf-soft"
              render={<button type="button" onClick={() => onSelect(option.id)} />}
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

function ActionList({
  situationId,
  completed,
  onBack,
  onStart,
}: {
  situationId: SituationId;
  completed: string[];
  onBack: () => void;
  onStart: (action: ReliefAction) => void;
}) {
  const situation = SITUATIONS.find((option) => option.id === situationId);

  return (
    <div className="grid gap-5">
      <Button variant="secondary" type="button" className="justify-self-start" onClick={onBack}>
        <ArrowLeft aria-hidden="true" className="size-4" />
        Change how you feel
      </Button>
      <div className="flex flex-wrap items-center gap-3">
        <Badge tone="ready">{situation?.label}</Badge>
        <p className="text-sm text-ink-soft">Here is what tends to help.</p>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {ACTIONS[situationId].map((option) => (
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
              <Button type="button" onClick={() => onStart(option)}>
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
}

/** Feeling, then exercise, then the exercise itself. Completions last for the visit. */
export function QuickRelief({ onExit }: { onExit: () => void }) {
  const [situationId, setSituationId] = useState<SituationId | null>(null);
  const [action, setAction] = useState<ReliefAction | null>(null);
  const [completed, setCompleted] = useState<string[]>([]);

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

  if (situationId)
    return (
      <ActionList
        situationId={situationId}
        completed={completed}
        onBack={() => setSituationId(null)}
        onStart={setAction}
      />
    );

  return <SituationPicker onExit={onExit} onSelect={setSituationId} />;
}
