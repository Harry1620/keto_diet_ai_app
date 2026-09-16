"use client";

import { HeartPulse } from "lucide-react";
import { MENTAL_TOOLS } from "@/components/features/mental/mental-tools";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

/** Shown once per browser, and again from the sidebar whenever asked. */
export function MentalIntro({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent showCloseButton={false}>
        <DialogHeader>
          <p className="text-xs font-bold text-ink-soft">Before you begin</p>
          <DialogTitle>How the mental tools work</DialogTitle>
          <DialogDescription>
            Choose the support that fits what you need right now. Either tool works on its own.
          </DialogDescription>
        </DialogHeader>

        <ol className="grid gap-4">
          {MENTAL_TOOLS.map((tool, index) => (
            <li key={tool.id} className="flex gap-3">
              <span className="grid size-7 shrink-0 place-items-center rounded-full bg-leaf-soft text-xs font-bold text-leaf-deep">
                {index + 1}
              </span>
              <div>
                <p className="text-copy-sm font-[700]">{tool.title}</p>
                <p className="text-sm text-ink-soft">{tool.description}</p>
              </div>
            </li>
          ))}
        </ol>

        <div className="flex gap-3 rounded-sm border border-danger/40 bg-[color-mix(in_srgb,var(--danger)_7%,var(--surface))] p-4">
          <HeartPulse aria-hidden="true" className="size-[18px] shrink-0 text-danger" />
          <p className="text-detail">
            These tools support general wellbeing. They do not diagnose or treat mental health
            conditions. If you are in immediate danger or crisis, contact local emergency services
            or a crisis line.
          </p>
        </div>

        <DialogFooter>
          <DialogClose render={<Button className="dark:text-paper" type="button" />}>
            I understand, continue
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
