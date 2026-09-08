import Link from "next/link";

export function BrandMark() {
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
      <span>nourish</span>
    </Link>
  );
}
