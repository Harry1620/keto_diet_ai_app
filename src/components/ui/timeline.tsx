import { cn } from "@/lib/utils";

function Timeline({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="timeline" className={cn("grid", className)} {...props} />;
}

function TimelineItem({
  icon,
  title,
  detail,
  meta,
  dateTime,
  titleAs: Title = "h3",
  trailing,
  className,
  ...props
}: React.ComponentProps<"article"> & {
  icon: React.ReactNode;
  title: string;
  detail: string;
  meta?: string;
  /** Machine-readable value for `meta`. Without it, `meta` renders as plain text. */
  dateTime?: string;
  /** Pick the level that follows the surrounding headings. */
  titleAs?: "h2" | "h3" | "h4";
  trailing?: React.ReactNode;
}) {
  return (
    <article
      data-slot="timeline-item"
      className={cn(
        "grid grid-cols-[34px_minmax(0,1fr)] items-start gap-3 border-t border-line py-[17px] first:border-t-0",
        "sm:grid-cols-[36px_minmax(0,1fr)_auto]",
        className,
      )}
      {...props}
    >
      <span className="grid size-[34px] place-items-center rounded-[11px] bg-surface-strong text-leaf [&_svg]:w-[17px]">
        {icon}
      </span>
      <div className="min-w-0">
        <Title className="mb-[3px] mt-px text-sm">{title}</Title>
        <p className="text-xs text-ink-soft">{detail}</p>
      </div>
      {meta || trailing ? (
        <div className="col-start-2 flex items-center gap-2 justify-self-start sm:col-start-3 sm:justify-self-end">
          {meta && dateTime ? (
            <time className="text-caption text-ink-soft" dateTime={dateTime}>
              {meta}
            </time>
          ) : meta ? (
            <span className="text-caption text-ink-soft">{meta}</span>
          ) : null}
          {trailing}
        </div>
      ) : null}
    </article>
  );
}

export { Timeline, TimelineItem };
