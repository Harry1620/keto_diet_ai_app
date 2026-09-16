"use client";

import { useEffect, useState } from "react";
import { MentalIntro } from "@/components/features/mental/mental-intro";
import { MENTAL_TOOLS, type MentalToolId } from "@/components/features/mental/mental-tools";
import { QuickRelief } from "@/components/features/mental/quick-relief";
import { WellnessCheckInForm } from "@/components/features/mental/wellness-check-in";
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
      <div className="grid gap-10 lg:grid-cols-[minmax(0,1.4fr)_minmax(300px,0.6fr)] lg:gap-12">
        <div className="grid content-start gap-10">
          <div className="divide-y divide-line border-y border-line">
            {MENTAL_TOOLS.map((tool) => (
              <section
                key={tool.id}
                className="group grid gap-5 px-3 py-8 transition-colors duration-150 hover:bg-surface-strong/60 focus-within:bg-surface-strong/60 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:gap-8"
              >
                <div className="max-w-[62ch]">
                  <h2 className="text-lg font-[700] tracking-title">{tool.title}</h2>
                  <p className="mt-2 text-sm leading-relaxed text-ink-soft">{tool.description}</p>
                  <p className="mt-3 text-detail font-[700] text-ink-soft">{tool.duration}</p>
                </div>
                <Button
                  className="justify-self-start group-hover:shadow-none dark:text-paper"
                  type="button"
                  onClick={() => setView(tool.id)}
                >
                  {tool.action}
                </Button>
              </section>
            ))}
          </div>
          {children}
        </div>
        <aside className="grid content-start gap-8">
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
