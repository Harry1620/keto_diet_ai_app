import Link from "next/link";
import { cn } from "@/lib/utils";

export function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <Link
      className="inline-flex shrink-0 items-center gap-2.5 text-xl font-[780] tracking-[-0.035em]"
      href="/"
      aria-label="Nourish home"
    >
      {/* The asymmetric leaf silhouette is a fixed brand asset; keep the radius and tilt. */}
      <span
        className="relative grid size-[25px] -rotate-[8deg] place-items-center rounded-[7px_14px_7px_14px] bg-leaf"
        aria-hidden="true"
      >
        <span className="h-[13px] w-0.5 rotate-[36deg] rounded-[1px] bg-white" />
      </span>
      {/* In the portal navbar the wordmark yields to the nav rail on small screens.
          The link keeps its accessible name either way. */}
      <span className={cn(compact && "hidden sm:inline")}>nourish</span>
    </Link>
  );
}
