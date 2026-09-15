"use client";

import { Button } from "@/components/ui/button";

export default function ErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="grid min-h-screen place-items-center content-center p-10 text-center">
      <p className="font-[750] text-leaf">Nourish could not open this view.</p>
      <h1 className="mb-[25px] mt-2.5 max-w-[18ch] text-[clamp(2.2rem,6vw,5rem)] leading-none tracking-[-0.04em]">
        The page hit an unexpected problem.
      </h1>
      <Button type="button" onClick={reset}>
        Try again
      </Button>
    </main>
  );
}
