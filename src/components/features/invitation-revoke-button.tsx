"use client";

import type { Id } from "@convex/_generated/dataModel";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { revokeInvitation } from "@/app/(auth)/onboarding/actions";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

/**
 * Deleting an invitation cannot be undone — the code is only stored as a hash, so
 * the same one can never be reissued — which is why it asks first.
 */
export function InvitationRevokeButton({
  invitationId,
  email,
}: {
  invitationId: Id<"clientInvitations">;
  email: string;
}) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  const revoke = () => {
    setError(null);
    startTransition(async () => {
      const result = await revokeInvitation(invitationId);
      if (result.error) {
        setError(result.error);
        return;
      }
      setOpen(false);
      router.refresh();
    });
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setError(null);
      }}
    >
      <DialogTrigger render={<Button type="button" variant="ghost" className="min-h-9 px-2.5" />}>
        Delete<span className="sr-only"> invitation for {email}</span>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Delete this invitation?</DialogTitle>
          <DialogDescription>
            The invitation for <span className="wrap-anywhere">{email}</span> stops working and
            leaves your caseload. Its code cannot be recovered, so inviting them again means
            creating a new code.
          </DialogDescription>
        </DialogHeader>
        {error && (
          <p role="alert" className="text-sm text-danger">
            {error}
          </p>
        )}
        <DialogFooter>
          <DialogClose render={<Button type="button" variant="secondary" />}>Keep it</DialogClose>
          <Button type="button" variant="danger" disabled={pending} onClick={revoke}>
            {pending ? "Deleting…" : "Delete invitation"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
