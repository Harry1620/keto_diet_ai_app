"use client";

import { Check, ChevronDown, UserPlus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { selectClient } from "@/app/(professional)/actions";
import { ClientInvitationDialog } from "@/components/features/client-invitation-dialog";
import { portalContextClassName } from "@/components/shells/portal-shell";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

export type SwitcherClient = { id: string; name: string };

export const ALL_CLIENTS_LABEL = "All clients";

export function ClientSwitcher({
  workspaceSlug,
  clients,
  selectedId,
  demo = false,
}: {
  workspaceSlug: string;
  clients: SwitcherClient[];
  selectedId?: string;
  demo?: boolean;
}) {
  const router = useRouter();
  const [inviteOpen, setInviteOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const selected = clients.find((client) => client.id === selectedId);

  // The cookie is read by server components, so the tree has to be refetched for the
  // new scope to reach the page below the shell.
  const choose = (clientId: string | null) =>
    startTransition(async () => {
      await selectClient(clientId);
      router.refresh();
    });

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          aria-busy={pending}
          aria-label="Switch client"
          className={cn(portalContextClassName, "cursor-pointer grid-cols-[12px_1fr_18px]")}
        >
          <span className="size-[9px] rounded-full bg-context shadow-[0_0_0_4px_color-mix(in_srgb,var(--context)_15%,transparent)]" />
          <span className="min-w-0">
            <strong className="block truncate text-detail">
              {selected?.name ?? ALL_CLIENTS_LABEL}
            </strong>
          </span>
          <ChevronDown aria-hidden="true" className="w-4 text-ink-soft" />
        </DropdownMenuTrigger>
        <DropdownMenuContent className="w-[max(var(--anchor-width),240px)]">
          <DropdownMenuGroup>
            <DropdownMenuItem
              aria-current={selected ? undefined : "true"}
              onClick={() => choose(null)}
            >
              {ALL_CLIENTS_LABEL}
              {!selected && <Check aria-hidden="true" className="ml-auto" />}
            </DropdownMenuItem>
            {clients.map((client) => (
              <DropdownMenuItem
                aria-current={client.id === selectedId ? "true" : undefined}
                key={client.id}
                onClick={() => choose(client.id)}
              >
                <span className="truncate">{client.name}</span>
                {client.id === selectedId && <Check aria-hidden="true" className="ml-auto" />}
              </DropdownMenuItem>
            ))}
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          {/* The menu closes on select, which would unmount a dialog rendered inside
              it, so the invite dialog is a sibling this item only opens. */}
          <DropdownMenuItem onClick={() => setInviteOpen(true)}>
            <UserPlus aria-hidden="true" />
            Invite client
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <ClientInvitationDialog
        demo={demo}
        onOpenChange={setInviteOpen}
        open={inviteOpen}
        workspaceSlug={workspaceSlug}
      />
    </>
  );
}
