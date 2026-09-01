"use client";

import { useState } from "react";

export function CheckInForm() {
  const [complete, setComplete] = useState(false);
  return (
    <form
      className="reflection-form panel"
      onSubmit={(event) => {
        event.preventDefault();
        setComplete(true);
      }}
    >
      <label>
        What went well?
        <textarea required placeholder="A meal, habit, or moment you want to keep." />
      </label>
      <label>
        Where did you get stuck?
        <textarea required placeholder="Tell your professional what felt difficult." />
      </label>
      <label>
        What kind of support would help?
        <select className="select" defaultValue="feedback">
          <option value="feedback">Plan feedback</option>
          <option value="message">A quick message</option>
          <option value="session">Discuss in next session</option>
        </select>
      </label>
      <div className="form-footer">
        <p aria-live="polite">
          {complete ? "Check-in recorded for review." : "Your answers go only to your care team."}
        </p>
        <button className="button button-primary" type="submit">
          Submit check-in
        </button>
      </div>
    </form>
  );
}
