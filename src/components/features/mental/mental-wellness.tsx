"use client";

import { useEffect, useState } from "react";
import { MentalIntro } from "@/components/features/mental/mental-intro";
import { MENTAL_TOOLS, type MentalToolId } from "@/components/features/mental/mental-tools";
import { QuickRelief } from "@/components/features/mental/quick-relief";
import { WellnessCheckInForm } from "@/components/features/mental/wellness-check-in";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const INTRO_KEY = "nourish:mental-intro-acknowledged";

export function MentalWellness({ children }: { children: React.ReactNode }) {
  const [view, setView] = useState<"menu" | MentalToolId>("menu");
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
            {MENTAL_TOOLS.map((tool) => (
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
