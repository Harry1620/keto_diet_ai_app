import { cn } from "@/lib/utils";

/**
 * Field label styled to the Nourish label spec. It renders a native `<label>`
 * and wraps its control, which is how the portal's forms are structured.
 */
function Label({ className, ...props }: React.ComponentProps<"label">) {
  return (
    // biome-ignore lint/a11y/noLabelWithoutControl: callers pass htmlFor and wrap their own control.
    <label
      data-slot="label"
      className={cn("grid gap-2 text-xs font-bold text-ink-soft", className)}
      {...props}
    />
  );
}

export { Label };
