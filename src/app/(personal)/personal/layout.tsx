import { PortalShell } from "@/components/shells/portal-shell";
import { requirePortal } from "@/lib/identity/server";
import { personalNav } from "@/lib/navigation";

export default async function PersonalLayout({ children }: { children: React.ReactNode }) {
  const account = await requirePortal("personal");
  return (
    <PortalShell
      contextLabel="Personal"
      contextDetail="Private workspace"
      nav={personalNav}
      accent="personal"
      demo={!account}
    >
      {children}
    </PortalShell>
  );
}
