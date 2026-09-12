"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";
import { Tabs } from "@/components/ui/tabs";

const spaces = ["personal", "professional", "client"];
const rotationDelay = 7000;

/** Automatically tour the spaces with a fade between their contents. */
export function FeatureTour({ children }: { children: ReactNode }) {
  const [value, setValue] = useState("personal");
  const [target, setTarget] = useState("personal");
  const [fading, setFading] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [focused, setFocused] = useState(false);
  const [visible, setVisible] = useState(false);
  const [pageVisible, setPageVisible] = useState(true);
  const container = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const syncPreference = () => setReducedMotion(preference.matches);
    const syncVisibility = () => setPageVisible(!document.hidden);
    syncPreference();
    syncVisibility();
    preference.addEventListener("change", syncPreference);
    document.addEventListener("visibilitychange", syncVisibility);
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), {
      threshold: 0.15,
    });
    if (container.current) observer.observe(container.current);
    return () => {
      observer.disconnect();
      preference.removeEventListener("change", syncPreference);
      document.removeEventListener("visibilitychange", syncVisibility);
    };
  }, []);

  useEffect(() => {
    if (reducedMotion || focused || !visible || !pageVisible) return;
    const timer = window.setTimeout(() => {
      setTarget(spaces[(spaces.indexOf(value) + 1) % spaces.length]);
    }, rotationDelay);
    return () => window.clearTimeout(timer);
  }, [reducedMotion, focused, visible, pageVisible, value]);

  useEffect(() => {
    if (target === value) {
      setFading(false);
      return;
    }
    setFading(true);
    const timer = window.setTimeout(
      () => {
        setValue(target);
        setFading(false);
      },
      reducedMotion ? 0 : 250,
    );
    return () => window.clearTimeout(timer);
  }, [target, value, reducedMotion]);

  return (
    <div ref={container}>
      <Tabs
        value={value}
        className="[&_[data-slot=tabs-content][data-ending-style]]:hidden [&_[data-slot=tabs-content]]:transition-opacity [&_[data-slot=tabs-content]]:duration-250 [&_[data-slot=tabs-content]]:ease-in-out data-[fading=true]:[&_[data-slot=tabs-content]]:opacity-0 motion-reduce:[&_[data-slot=tabs-content]]:transition-none"
        data-fading={fading}
        onValueChange={(next) => {
          if (typeof next === "string" && spaces.includes(next)) setTarget(next);
        }}
        onFocusCapture={() => setFocused(true)}
        onBlurCapture={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false);
        }}
      >
        {children}
      </Tabs>
    </div>
  );
}
