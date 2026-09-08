"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

export function CheckInForm() {
  const [complete, setComplete] = useState(false);
  return (
    <Card
      className="grid gap-[22px]"
      render={
        <form
          onSubmit={(event) => {
            event.preventDefault();
            setComplete(true);
          }}
        />
      }
    >
      <Label htmlFor="went-well">
        What went well?
        <Textarea
          id="went-well"
          required
          placeholder="A meal, habit, or moment you want to keep."
        />
      </Label>
      <Label htmlFor="stuck">
        Where did you get stuck?
        <Textarea id="stuck" required placeholder="Tell your professional what felt difficult." />
      </Label>
      <Label htmlFor="support">
        What kind of support would help?
        <Select id="support" defaultValue="feedback">
          <option value="feedback">Plan feedback</option>
          <option value="message">A quick message</option>
          <option value="session">Discuss in next session</option>
        </Select>
      </Label>
      <div className="flex flex-col items-stretch justify-between gap-[18px] sm:flex-row sm:items-center">
        <p aria-live="polite" className="text-xs text-ink-soft">
          {complete ? "Check-in recorded for review." : "Your answers go only to your care team."}
        </p>
        <Button type="submit">Submit check-in</Button>
      </div>
    </Card>
  );
}
