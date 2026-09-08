import { cn } from "@/lib/utils";

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "min-h-[120px] w-full resize-y rounded-md border border-line bg-paper px-[13px] py-3 text-ink",
        "placeholder:text-[color-mix(in_srgb,var(--ink-soft)_78%,transparent)]",
        "disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
}

export { Textarea };
