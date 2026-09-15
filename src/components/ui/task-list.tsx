import { cn } from "@/lib/utils";

function TaskList({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="task-list" className={cn("grid", className)} {...props} />;
}

function TaskItem({
  marker,
  title,
  detail,
  due,
  className,
  ...props
}: React.ComponentProps<"div"> & {
  marker: React.ReactNode;
  title: string;
  detail: string;
  due: string;
}) {
  return (
    <div
      data-slot="task-item"
      className={cn(
        "grid grid-cols-[18px_1fr_auto] items-center gap-2.5 border-t border-line py-[13px] first:border-t-0",
        className,
      )}
      {...props}
    >
      {marker}
      <div className="min-w-0">
        <strong className="block text-detail">{title}</strong>
        <small className="text-ink-soft">{detail}</small>
      </div>
      <time className="text-caption text-ink-soft">{due}</time>
    </div>
  );
}

/** Unchecked task marker matching the design system's 5px-radius check. */
function TaskCheck({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      className={cn("size-[17px] rounded-xs border-[1.5px] border-line-strong", className)}
      {...props}
    />
  );
}

export { TaskCheck, TaskItem, TaskList };
