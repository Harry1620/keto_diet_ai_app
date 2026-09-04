import { PortalShell } from "@/components/shells/portal-shell";
import { personalNav } from "@/lib/navigation";

export default function PersonalLayout({ children }: { children: React.ReactNode }) {
  return (
    <PortalShell
      contextLabel="Personal"
      contextDetail="Private workspace"
      nav={personalNav}
      accent="personal"
    >
      {children}
    </PortalShell>
  );
}
