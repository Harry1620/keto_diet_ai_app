"use client";

import { useState } from "react";

export function ReflectionForm() {
  const [rating, setRating] = useState<number>();
  const [saved, setSaved] = useState(false);

  return (
    <form
      className="reflection-form"
      onSubmit={(event) => {
        event.preventDefault();
        setSaved(true);
      }}
    >
      <label>
        How are you feeling today?
        <textarea name="reflection" placeholder="A few honest lines are enough." required />
      </label>
      <fieldset className="rating-fieldset">
        <legend>Energy</legend>
        <div className="rating-row">
          {[1, 2, 3, 4, 5].map((value) => (
            <button
              aria-pressed={rating === value}
              key={value}
              onClick={() => setRating(value)}
              type="button"
            >
              {value}
            </button>
          ))}
        </div>
      </fieldset>
      <div className="form-footer">
        <p aria-live="polite">
          {saved
            ? "Reflection saved in this demo session."
            : "Private until you choose to share it."}
        </p>
        <button className="button button-primary" type="submit">
          Save reflection
        </button>
      </div>
    </form>
  );
}
