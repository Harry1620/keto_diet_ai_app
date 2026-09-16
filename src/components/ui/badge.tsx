"use client";

import { useRender } from "@base-ui/react/use-render";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex min-h-[26px] items-center whitespace-nowrap rounded-full px-[9px] py-1 text-caption font-badge",
  {
    variants: {
      tone: {
        ready: "bg-leaf-soft text-leaf-deep",
        attention: "bg-amber-soft text-amber",
        quiet: "bg-surface-strong text-ink-soft",
        info: "bg-indigo-soft text-indigo",
      },
    },
    defaultVariants: {
      tone: "quiet",
    },
  },
);

function Badge({
  className,
  tone,
  render,
  ...props
}: useRender.ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return useRender({
    render,
    defaultTagName: "span",
    props: {
      "data-slot": "badge",
      className: cn(badgeVariants({ tone }), className),
      ...props,
    },
  });
}

export { Badge, badgeVariants };
