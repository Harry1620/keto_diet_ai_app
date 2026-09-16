"use client";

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
}: {
  workspaceSlug: string;
  label?: string;
  variant?: React.ComponentProps<typeof Button>["variant"];
}) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button type="button" variant={variant} />}>{label}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Invite a client</DialogTitle>
          <DialogDescription>
            Create a single-use invitation for their email address. It expires in seven days.
          </DialogDescription>
        </DialogHeader>
        {/* The code stays on screen after it is created, so the caseload refreshes in
            the background rather than closing the dialog out from under it. */}
        <ClientInvitationForm workspaceSlug={workspaceSlug} onCreated={() => router.refresh()} />
      </DialogContent>
    </Dialog>
  );
}
