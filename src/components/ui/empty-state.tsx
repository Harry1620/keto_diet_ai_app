import type { LucideIcon } from "lucide-react";

export function EmptyState({
  icon: Icon,
  title,
  body,
  action,
}: {
  icon: LucideIcon;
  title: string;
  body: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="mx-auto my-[50px] grid min-h-[360px] max-w-[520px] content-center justify-items-center text-center">
      <Icon aria-hidden="true" className="size-[38px] text-leaf" />
      <h2 className="mb-2 mt-5 text-[25px]">{title}</h2>
      <p className="mb-[22px] max-w-[48ch] text-ink-soft">{body}</p>
      {action}
    </div>
  );
}
