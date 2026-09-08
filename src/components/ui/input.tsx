import { cn } from "@/lib/utils";

function Input({ className, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      data-slot="input"
      className={cn(
        "min-h-[46px] w-full rounded-md border border-line bg-paper px-[13px] py-3 text-ink",
        "placeholder:text-[color-mix(in_srgb,var(--ink-soft)_78%,transparent)]",
        "disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
}

export { Input };
