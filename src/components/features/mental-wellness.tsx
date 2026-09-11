"use client";

import { Dialog } from "@base-ui/react/dialog";
import { ClipboardCheck, HeartPulse, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import { QuickRelief } from "@/components/features/quick-relief";
import { WellnessCheckInForm } from "@/components/features/wellness-check-in";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const INTRO_KEY = "nourish:mental-intro-acknowledged";

/** The two tools this page offers, shown on the menu and inside the intro. */
const TOOLS = [
  {
    id: "checkin" as const,
    icon: ClipboardCheck,
    title: "Weekly check-in",
    description:
      "Answer a short wellness questionnaire and get a summary with self-care suggestions.",
    badge: "About 3 minutes",
    action: "Start check-in",
  },
  {
    id: "relief" as const,
    icon: Sparkles,
    title: "Quick relief",
    description:
      "Pick how you feel, then follow a guided breathing, grounding, movement, journaling, or mindfulness exercise.",
    badge: "Help right now",
    action: "Find an exercise",
  },
];

function MentalIntro({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Dialog.Root open={open} onOpenChange={(next) => !next && onClose()}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-40 bg-[color-mix(in_srgb,var(--ink)_45%,transparent)]" />
        <Dialog.Popup className="-translate-x-1/2 -translate-y-1/2 fixed top-1/2 left-1/2 z-50 grid max-h-[88vh] w-[min(560px,calc(100vw-32px))] gap-5 overflow-y-auto rounded-xl border border-line bg-surface p-6 shadow-object">
          <div>
            <p className="text-xs font-bold text-ink-soft">Before you begin</p>
            <Dialog.Title className="mt-1 text-xl tracking-[-0.025em]">
              How the mental tools work
            </Dialog.Title>
            <Dialog.Description className="mt-1.5 text-[15px] text-ink-soft">
              Choose the support that fits what you need right now. Either tool works on its own.
            </Dialog.Description>
          </div>

          <ol className="grid gap-4">
            {TOOLS.map((tool, index) => (
              <li key={tool.id} className="flex gap-3">
                <span className="grid size-7 shrink-0 place-items-center rounded-full bg-leaf-soft text-xs font-bold text-leaf-deep">
                  {index + 1}
                </span>
                <div>
                  <p className="text-[15px] font-[700]">{tool.title}</p>
                  <p className="text-sm text-ink-soft">{tool.description}</p>
                </div>
              </li>
            ))}
          </ol>

          <div className="flex gap-3 rounded-sm border border-danger/40 bg-[color-mix(in_srgb,var(--danger)_7%,var(--surface))] p-4">
            <HeartPulse aria-hidden="true" className="size-[18px] shrink-0 text-danger" />
            <p className="text-[13px]">
              These tools support general wellbeing. They do not diagnose or treat mental health
              conditions. If you are in immediate danger or crisis, contact local emergency services
              or a crisis line.
            </p>
          </div>

          <Dialog.Close render={<Button className="dark:text-paper" type="button" />}>
            I understand, continue
          </Dialog.Close>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export function MentalWellness({ children }: { children: React.ReactNode }) {
  const [view, setView] = useState<"menu" | "checkin" | "relief">("menu");
  const [showIntro, setShowIntro] = useState(false);

  useEffect(() => {
    try {
      if (localStorage.getItem(INTRO_KEY) !== "true") setShowIntro(true);
    } catch {
      // The page stays usable when browser storage is unavailable.
    }
  }, []);

  const closeIntro = () => {
    try {
      localStorage.setItem(INTRO_KEY, "true");
    } catch {
      // Acknowledgement simply is not remembered without storage.
    }
    setShowIntro(false);
  };

  if (view === "checkin") return <WellnessCheckInForm onExit={() => setView("menu")} />;
  if (view === "relief") return <QuickRelief onExit={() => setView("menu")} />;

  return (
    <>
      <MentalIntro open={showIntro} onClose={closeIntro} />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(300px,0.6fr)]">
        <div className="grid content-start gap-6">
          <div className="grid gap-4 sm:grid-cols-2">
            {TOOLS.map((tool) => (
              <Card key={tool.id} className="grid content-start gap-4">
                <div className="flex items-start justify-between gap-3">
                  <span className="grid size-10 place-items-center rounded-lg bg-leaf-soft text-leaf-deep">
                    <tool.icon aria-hidden="true" className="size-[18px]" />
                  </span>
                  <Badge tone="quiet">{tool.badge}</Badge>
                </div>
                <div>
                  <h2 className="text-[17px] font-[700] tracking-[-0.025em]">{tool.title}</h2>
                  <p className="mt-1 text-sm text-ink-soft">{tool.description}</p>
                </div>
                <Button
                  className="justify-self-start dark:text-paper"
                  type="button"
                  onClick={() => setView(tool.id)}
                >
                  {tool.action}
                </Button>
              </Card>
            ))}
          </div>
          {children}
        </div>
        <aside className="grid content-start gap-5">
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Recent pattern</CardTitle>
                <CardDescription>From your own entries</CardDescription>
              </div>
            </CardHeader>
            <CardContent className="grid gap-4">
              <p className="text-lg leading-relaxed">
                “Afternoon energy is more stable on days with an unrushed lunch.”
              </p>
              <p className="text-sm text-ink-soft">This is an observation, not medical advice.</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <div>
                <CardTitle>How this works</CardTitle>
                <CardDescription>Scope and limits</CardDescription>
              </div>
            </CardHeader>
            <CardContent className="grid gap-4">
              <p className="text-sm text-ink-soft">
                These tools support general wellbeing. They do not diagnose or treat mental health
                conditions.
              </p>
              <Button
                variant="secondary"
                type="button"
                className="justify-self-start"
                onClick={() => setShowIntro(true)}
              >
                Read the summary again
              </Button>
            </CardContent>
          </Card>
        </aside>
      </div>
    </>
  );
}
