"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

const ENERGY_VALUES = ["1", "2", "3", "4", "5"];

export function ReflectionForm() {
  // Base UI models toggle group value as an array even in single-select mode.
  const [rating, setRating] = useState<string[]>([]);
  const [saved, setSaved] = useState(false);

  return (
    <form
      className="grid gap-[22px]"
      onSubmit={(event) => {
        event.preventDefault();
        setSaved(true);
      }}
    >
      <Label htmlFor="reflection">
        How are you feeling today?
        <Textarea
          id="reflection"
          name="reflection"
          placeholder="A few honest lines are enough."
          required
        />
      </Label>
      <fieldset className="m-0 min-w-0 border-0 p-0">
        <legend className="mb-2 text-xs font-bold text-ink-soft">Energy</legend>
        <ToggleGroup value={rating} onValueChange={setRating}>
          {ENERGY_VALUES.map((value) => (
            <ToggleGroupItem key={value} value={value} aria-label={`Energy ${value}`}>
              {value}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </fieldset>
      <div className="flex flex-col items-stretch justify-between gap-[18px] sm:flex-row sm:items-center">
        <p aria-live="polite" className="text-xs text-ink-soft">
          {saved
            ? "Reflection saved in this demo session."
            : "Private until you choose to share it."}
        </p>
        <Button type="submit">Save reflection</Button>
      </div>
    </form>
  );
}
