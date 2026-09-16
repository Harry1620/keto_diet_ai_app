"use client";

import {
  Eye,
  Footprints,
  Heart,
  Lightbulb,
  MessageCircle,
  Move,
  NotebookPen,
  PersonStanding,
  Target,
  Trees,
  Waves,
  Wind,
} from "lucide-react";
import type { ReliefIcon } from "@/features/mental/relief";

const reliefIcons: Record<ReliefIcon, typeof Wind> = {
  breath: Wind,
  wave: Waves,
  spark: Lightbulb,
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

export function ReliefIconMark({ icon }: { icon: ReliefIcon }) {
  const Icon = reliefIcons[icon];
  return (
    <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-leaf-soft text-leaf-deep">
      <Icon aria-hidden="true" className="size-[18px]" />
    </span>
  );
}
