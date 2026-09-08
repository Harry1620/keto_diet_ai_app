"use client";

import { useRender } from "@base-ui/react/use-render";
import { cn } from "@/lib/utils";

/**
 * Panels follow the Flat Operations Rule: borders and tonal fills carry depth,
 * so no shadow is applied here. Use `flat` where a boxed card would add noise.
 */
function Card({
  className,
  flat = false,
  render,
  ...props
}: useRender.ComponentProps<"div"> & { flat?: boolean }) {
  return useRender({
    render,
    defaultTagName: "div",
    props: {
      "data-slot": "card",
      className: cn(
        flat
          ? "border-line border-y py-6"
          : "rounded-xl border border-line bg-surface px-4 py-5 sm:p-6",
        className,
      ),
      ...props,
    },
  });
}

function CardHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-header"
      className={cn("mb-5 flex items-center justify-between gap-4", className)}
      {...props}
    />
  );
}

function CardTitle({ className, ...props }: React.ComponentProps<"h2">) {
  return (
    <h2
      data-slot="card-title"
      className={cn("text-xl tracking-[-0.025em]", className)}
      {...props}
    />
  );
}

function CardDescription({ className, ...props }: React.ComponentProps<"p">) {
  return (
    <p
      data-slot="card-description"
      className={cn("mt-1 text-[13px] text-ink-soft", className)}
      {...props}
    />
  );
}

function CardContent({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="card-content" className={cn(className)} {...props} />;
}

function CardFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-footer"
      className={cn("mt-[18px] flex items-center justify-between gap-2.5", className)}
      {...props}
    />
  );
}

export { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle };
