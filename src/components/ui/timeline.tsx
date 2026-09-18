import Link from "next/link";
import { cn } from "@/lib/utils";

function Timeline({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="timeline" className={cn("grid", className)} {...props} />;
}

function TimelineItem({
  icon,
  title,
  detail,
  href,
  meta,
  trailing,
  className,
  ...props
}: React.ComponentProps<"article"> & {
  icon: React.ReactNode;
  title: string;
  detail: string;
  href?: string;
  meta?: string;
  trailing?: React.ReactNode;
}) {
  return (
    <article
      data-slot="timeline-item"
      className={cn(
        "grid grid-cols-[34px_minmax(0,1fr)] items-start gap-3 border-t border-line py-[17px] first:border-t-0",
        "sm:grid-cols-[36px_minmax(0,1fr)_auto]",
        // An item that leads somewhere is clickable across its whole row, not just on
        // the few words of its title.
        href && "relative hover:bg-paper",
        className,
      )}
      {...props}
    >
      <span className="grid size-[34px] place-items-center rounded-[11px] bg-surface-strong text-leaf [&_svg]:w-[17px]">
        {icon}
      </span>
      <div className="min-w-0">
        <h3 className="mb-[3px] mt-px text-sm">
          {href ? (
            <Link className="after:absolute after:inset-0 hover:underline" href={href}>
              {title}
            </Link>
          ) : (
            title
          )}
        </h3>
        <p className="text-xs text-ink-soft">{detail}</p>
      </div>
      {meta || trailing ? (
        <div className="col-start-2 flex items-center gap-2 justify-self-start sm:col-start-3 sm:justify-self-end">
          {meta ? <time className="text-caption text-ink-soft">{meta}</time> : null}
          {trailing}
        </div>
      ) : null}
    </article>
  );
}

export { Timeline, TimelineItem };
