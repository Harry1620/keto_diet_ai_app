import { cn } from "@/lib/utils";

function MetricRow({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="metric-row"
      className={cn("grid grid-cols-1 sm:grid-cols-3", className)}
      {...props}
    />
  );
}

function Metric({
  label,
  value,
  note,
  className,
  ...props
}: React.ComponentProps<"div"> & { label: string; value: React.ReactNode; note?: string }) {
  return (
    <div
      data-slot="metric"
      className={cn(
        "border-b border-line py-4 last:border-b-0",
        "sm:border-b-0 sm:border-r sm:pb-3 sm:pr-5 sm:pt-2.5 sm:last:border-r-0",
        "sm:[&:not(:first-child)]:pl-5",
        className,
      )}
      {...props}
    >
      <span className="text-xs font-[680] text-ink-soft">{label}</span>
      <strong className="mt-[5px] block text-[clamp(1.8rem,4vw,3.3rem)] tabular-nums tracking-[-0.04em]">
        {value}
      </strong>
      {note ? <small className="mt-1.5 block text-ink-soft">{note}</small> : null}
    </div>
  );
}

export { Metric, MetricRow };
