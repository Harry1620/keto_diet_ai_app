"use client";

import { useUser } from "@clerk/nextjs";
import { createContext, useContext, useEffect, useState } from "react";

type Reflection = { body: string; energy?: number; date: string };
type ReflectionState = {
  entry: Reflection | null;
  ready: boolean;
  /** Clerk user id, "guest", or "demo". Null until Clerk has loaded. */
  scope: string | null;
  save: (body: string, energy?: number) => void;
};
const ReflectionContext = createContext<ReflectionState | null>(null);

export function localDay() {
  const now = new Date();
  return `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`;
}

function ReflectionStore({ scope, children }: { scope: string | null; children: React.ReactNode }) {
  const [entry, setEntry] = useState<Reflection | null>(null);
  const [ready, setReady] = useState(false);
  const key = `nourish:reflection:${scope}`;

  useEffect(() => {
    if (!scope) return;
    try {
      const stored = JSON.parse(sessionStorage.getItem(key) || "null");
      if (
        stored &&
        typeof stored.body === "string" &&
        stored.date === localDay() &&
        (stored.energy === undefined ||
          (Number.isInteger(stored.energy) && stored.energy >= 1 && stored.energy <= 5))
      ) {
        setEntry(stored);
      }
    } catch {
      // The form remains usable if browser storage is unavailable or invalid.
    }
    setReady(true);
  }, [key, scope]);

  const save = (body: string, energy?: number) => {
    if (!scope || !ready) throw new Error("Your profile is still loading. Try again shortly.");
    const next = { body: body.trim(), energy, date: localDay() };
    if (!next.body) throw new Error("Write a few words before saving.");
    sessionStorage.setItem(key, JSON.stringify(next));
    setEntry(next);
  };

  return (
    <ReflectionContext.Provider value={{ entry, ready, scope, save }}>
      {children}
    </ReflectionContext.Provider>
  );
}

function ConnectedReflections({ children }: { children: React.ReactNode }) {
  const { user, isLoaded } = useUser();
  const scope = isLoaded ? (user?.id ?? "guest") : null;
  return (
    <ReflectionStore key={scope ?? "loading"} scope={scope}>
      {children}
    </ReflectionStore>
  );
}

export function ReflectionProvider({ children }: { children: React.ReactNode }) {
  return process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY ? (
    <ConnectedReflections>{children}</ConnectedReflections>
  ) : (
    <ReflectionStore scope="demo">{children}</ReflectionStore>
  );
}

export function useReflection() {
  const state = useContext(ReflectionContext);
  if (!state) throw new Error("ReflectionProvider is required.");
  return state;
}
