"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ClientInvitationForm } from "@/components/features/client-invitation-form";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

export function ClientInvitationDialog({
  workspaceSlug,
  label = "Add client",
  variant,
  demo = false,
  open,
  onOpenChange,
}: {
  workspaceSlug: string;
  label?: string;
  variant?: React.ComponentProps<typeof Button>["variant"];
  demo?: boolean;
  // Controlled from the outside when the opener lives somewhere that unmounts on
  // click, such as a dropdown menu item.
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  const [ownOpen, setOwnOpen] = useState(false);
  const controlled = open !== undefined;
  const router = useRouter();
  return (
    <Dialog
      open={controlled ? open : ownOpen}
      onOpenChange={controlled ? onOpenChange : setOwnOpen}
    >
      {!controlled && (
        <DialogTrigger render={<Button type="button" variant={variant} />}>{label}</DialogTrigger>
      )}
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Invite a client</DialogTitle>
          <DialogDescription>
            Create a single-use invitation for their email address. It expires in seven days.
          </DialogDescription>
        </DialogHeader>
        {demo ? (
          // The tour has no account behind it, so the form would only fail on submit.
          <div className="grid gap-4">
            <p className="text-sm text-ink-soft">
              The sample workspace is read-only. Sign in to invite clients into a workspace of your
              own.
            </p>
            <Button render={<Link href="/sign-in" />}>Sign in</Button>
          </div>
        ) : (
          // The code stays on screen after it is created, so the caseload refreshes in
          // the background rather than closing the dialog out from under it.
          <ClientInvitationForm workspaceSlug={workspaceSlug} onCreated={() => router.refresh()} />
        )}
      </DialogContent>
    </Dialog>
  );
}
