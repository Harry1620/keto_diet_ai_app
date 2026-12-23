"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// Shared by every error.tsx. Retrying can land straight back in the same crash, so
// the view always offers a plain link out as well.
export function ErrorView({
  retry,
  homeHref,
  homeLabel,
  className,
}: {
  retry: () => void;
  homeHref: string;
  homeLabel: string;
  className?: string;
}) {
  return (
    <section className={cn("grid place-items-center content-center p-10 text-center", className)}>
      <p className="font-[750] text-leaf">Nourish could not open this view.</p>
      <h1 className="mb-[25px] mt-2.5 max-w-[18ch] text-[clamp(2.2rem,6vw,5rem)] leading-none tracking-display">
        The page hit an unexpected problem.
      </h1>
      <div className="flex flex-wrap justify-center gap-2.5">
        <Button type="button" onClick={retry}>
          Try again
        </Button>
        <Button variant="secondary" render={<Link href={homeHref} />}>
          {homeLabel}
        </Button>
      </div>
    </section>
  );
}
