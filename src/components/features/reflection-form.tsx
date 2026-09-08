"use client";

import { useEffect, useState } from "react";
import { localDay, useReflection } from "@/components/providers/reflection-provider";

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
      className="reflection-form"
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
      <label>
        How are you feeling today?
        <textarea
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
      </label>
      <fieldset className="rating-fieldset">
        <legend>Energy</legend>
        <div className="rating-row">
          {[1, 2, 3, 4, 5].map((value) => (
            <button
              aria-pressed={rating === value}
              key={value}
              onClick={() => {
                setRating(value);
                setSaved(false);
              }}
              disabled={!ready}
              type="button"
            >
              {value}
            </button>
          ))}
        </div>
      </fieldset>
      <div className="form-footer">
        <p aria-live="polite">
          {error ||
            (saved
              ? "Saved for this browser tab. Your overview is updated."
              : "Saved only in this browser tab, not synced across devices.")}
        </p>
        <button className="button button-primary" type="submit" disabled={!ready}>
          Save reflection
        </button>
      </div>
    </form>
  );
}
