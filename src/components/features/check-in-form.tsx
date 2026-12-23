"use client";

import { useState, useTransition } from "react";
import { submitCheckIn } from "@/app/(client)/client/[relationshipId]/check-ins/actions";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { supportRequests } from "@/features/clients/check-ins";

type SupportRequest = (typeof supportRequests)[number];

// Without a relationship the form is the public tour, so nothing leaves the page.
export function CheckInForm({ relationshipId }: { relationshipId?: string }) {
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  return (
    <Card
      className="grid gap-layout"
      render={
        <form
          onSubmit={(event) => {
            event.preventDefault();
            const form = event.currentTarget;
            const data = new FormData(form);
            const supportRequest = String(data.get("support"));
            const input = {
              wins: String(data.get("went-well") ?? ""),
              blockers: String(data.get("stuck") ?? ""),
              supportRequest: (supportRequests.includes(supportRequest as SupportRequest)
                ? supportRequest
                : "feedback") as SupportRequest,
            };
            setError("");
            setStatus("");
            if (!relationshipId) {
              setStatus("This is the sample portal, so nothing was sent.");
              return;
            }
            startTransition(async () => {
              const result = await submitCheckIn(relationshipId, input);
              if ("error" in result) {
                setError(result.error ?? "Your check-in could not be sent. Try again.");
                return;
              }
              form.reset();
              setStatus(
                "Check-in saved. Your professional can see the date, not your answers yet.",
              );
            });
          }}
        />
      }
    >
      <Label htmlFor="went-well">
        What went well?
        <Textarea
          id="went-well"
          name="went-well"
          required
          maxLength={2000}
          placeholder="A meal, habit, or moment you want to keep."
        />
      </Label>
      <Label htmlFor="stuck">
        Where did you get stuck?
        <Textarea
          id="stuck"
          name="stuck"
          required
          maxLength={2000}
          placeholder="What felt difficult this week."
        />
      </Label>
      <Label htmlFor="support">
        What kind of support would help?
        <Select id="support" name="support" defaultValue="feedback">
          <option value="feedback">Plan feedback</option>
          <option value="message">A quick message</option>
          <option value="session">Discuss in next session</option>
        </Select>
      </Label>
      <div className="flex flex-col items-stretch justify-between gap-stack sm:flex-row sm:items-center">
        {error ? (
          <p role="alert" className="text-xs text-danger">
            {error}
          </p>
        ) : (
          <p aria-live="polite" className="text-xs text-ink-soft">
            {status ||
              (relationshipId
                ? "Your professional sees when you checked in. Nourish cannot show them your answers yet."
                : "Your answers go only to your care team.")}
          </p>
        )}
        <Button type="submit" disabled={pending}>
          {pending ? "Sending…" : "Submit check-in"}
        </Button>
      </div>
    </Card>
  );
}
