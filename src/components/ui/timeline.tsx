import { cn } from "@/lib/utils";

function Timeline({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="timeline" className={cn("grid", className)} {...props} />;
}

function TimelineItem({
  icon,
  title,
  detail,
  meta,
  trailing,
  className,
  ...props
}: React.ComponentProps<"article"> & {
  icon: React.ReactNode;
  title: string;
  detail: string;
  meta?: string;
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
        <h3 className="mb-[3px] mt-px text-sm">{title}</h3>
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
