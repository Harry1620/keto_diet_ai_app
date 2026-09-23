"use client";

import { useEffect, useState } from "react";
import { localDay, useReflection } from "@/components/providers/reflection-provider";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

export function ReflectionForm() {
  const [rating, setRating] = useState<number>();
  const [saved, setSaved] = useState(false);
  const [body, setBody] = useState("");
  const [error, setError] = useState("");
  const { entry, ready, save } = useReflection();

  useEffect(() => {
    if (entry?.date === localDay()) {
      setBody(entry.body);
      setRating(entry.energy);
    }
  }, [entry]);

  return (
    <form
      className="grid gap-6"
      onSubmit={(event) => {
        event.preventDefault();
        try {
          save(body, rating);
          setSaved(true);
          setError("");
        } catch (error) {
          setSaved(false);
          setError(error instanceof Error ? error.message : "Could not save. Please try again.");
        }
      }}
    >
      <Label htmlFor="reflection">
        How are you feeling today?
        <Textarea
          id="reflection"
          name="reflection"
          placeholder="A few honest lines are enough."
          required
          value={body}
          disabled={!ready}
          onChange={(event) => {
            setBody(event.target.value);
            setSaved(false);
          }}
        />
      </Label>
      <fieldset className="grid gap-2" disabled={!ready}>
        <legend id="energy-label" className="mb-2 text-xs font-bold text-ink-soft">
          Energy
        </legend>
        <ToggleGroup
          aria-labelledby="energy-label"
          value={rating === undefined ? [] : [String(rating)]}
          onValueChange={(values) => {
            setRating(values[0] === undefined ? undefined : Number(values[0]));
            setSaved(false);
          }}
          disabled={!ready}
        >
          {[1, 2, 3, 4, 5].map((value) => (
            <ToggleGroupItem
              key={value}
              value={String(value)}
              aria-label={`Energy ${value} of 5`}
              disabled={!ready}
              type="button"
            >
              {value}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </fieldset>
      <div className="flex flex-col items-stretch justify-between gap-4 sm:flex-row sm:items-center">
        <p aria-live="polite" className="text-xs text-ink-soft">
          {error ||
            (saved
              ? "Saved in this browser tab. It shows on your overview for the rest of today."
              : "Saved only in this browser tab, not synced across devices.")}
        </p>
        <Button className="dark:text-paper" type="submit" disabled={!ready}>
          Save reflection
        </Button>
      </div>
    </form>
  );
}
