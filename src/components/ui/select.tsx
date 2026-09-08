import { cn } from "@/lib/utils";

/**
 * Native select styled to the Nourish field spec. The portal's selects are short,
 * static option lists, so they stay native for built-in mobile and assistive behavior.
 */
function Select({ className, ...props }: React.ComponentProps<"select">) {
  return (
    <select
      data-slot="select"
      className={cn(
        "min-h-[46px] w-full rounded-md border border-line bg-paper px-[13px] py-3 text-ink",
        "disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
}

export { Select };
