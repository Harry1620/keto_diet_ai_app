"use client";

import { Toggle } from "@base-ui/react/toggle";
import { ToggleGroup as ToggleGroupPrimitive } from "@base-ui/react/toggle-group";
import { cn } from "@/lib/utils";

function ToggleGroup({ className, ...props }: React.ComponentProps<typeof ToggleGroupPrimitive>) {
  return (
    <ToggleGroupPrimitive
      data-slot="toggle-group"
      className={cn("grid grid-cols-5 gap-2", className)}
      {...props}
    />
  );
}

function ToggleGroupItem({ className, ...props }: React.ComponentProps<typeof Toggle>) {
  return (
    <Toggle
      data-slot="toggle-group-item"
      className={cn(
        "min-h-12 cursor-pointer rounded-sm border border-line bg-paper",
        "hover:border-leaf hover:bg-leaf-soft hover:text-leaf-deep",
        "data-[pressed]:border-leaf data-[pressed]:bg-leaf-soft data-[pressed]:text-leaf-deep",
        className,
      )}
      {...props}
    />
  );
}

export { ToggleGroup, ToggleGroupItem };
