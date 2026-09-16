"use client";

import { useRender } from "@base-ui/react/use-render";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex cursor-pointer items-center justify-center gap-[9px] whitespace-nowrap border border-transparent font-action transition-[transform,background-color,box-shadow] duration-150 ease-out hover:-translate-y-px disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        primary: "bg-leaf text-white shadow-action hover:bg-leaf-deep",
        secondary: "border-line bg-surface text-ink",
        quiet: "bg-surface-strong text-ink",
        danger: "bg-[color-mix(in_srgb,var(--danger)_12%,var(--surface))] text-danger",
        ghost: "hover:bg-paper hover:text-ink",
      },
      size: {
        default: "min-h-11 rounded-lg px-4 py-2.5",
        icon: "grid size-[42px] place-items-center rounded-lg border-line bg-surface p-0 [&_svg]:size-[18px]",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "default",
    },
  },
);

function Button({
  className,
  variant,
  size,
  render,
  ...props
}: useRender.ComponentProps<"button"> & VariantProps<typeof buttonVariants>) {
  return useRender({
    render,
    defaultTagName: "button",
    props: {
      "data-slot": "button",
      className: cn(buttonVariants({ variant, size }), className),
      ...props,
    },
  });
}

export { Button, buttonVariants };
