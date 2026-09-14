import type { PortalNavItem } from "@/components/shells/portal-shell";

export const personalNav: PortalNavItem[] = [
  { href: "/personal", label: "Overview", icon: "home" },
  { href: "/personal/meals", label: "Nutrition", icon: "meal" },
  { href: "/personal/mental", label: "Mental", icon: "brain" },
  { href: "/personal/sports", label: "Sports", icon: "sport" },
  { href: "/personal/blood-reports", label: "Blood reports", icon: "bloodReport" },
];

export function professionalNav(workspaceSlug: string): PortalNavItem[] {
  const root = `/pro/${workspaceSlug}`;
  return [
    { href: root, label: "Overview", icon: "gauge" },
    { href: `${root}/clients`, label: "Clients", icon: "users" },
    { href: `${root}/knowledge`, label: "Knowledge", icon: "book" },
    { href: `${root}/plans`, label: "Plans", icon: "plan" },
    { href: `${root}/messages`, label: "Messages", icon: "message" },
    { href: `${root}/settings`, label: "Settings", icon: "settings" },
  ];
}

export function clientNav(relationshipId: string): PortalNavItem[] {
  const root = `/client/${relationshipId}`;
  return [
    { href: root, label: "Today", icon: "activity" },
    { href: `${root}/plan`, label: "My plan", icon: "file" },
    { href: `${root}/check-ins`, label: "Check-in", icon: "checkIn" },
    { href: `${root}/progress`, label: "Progress", icon: "chart" },
    { href: `${root}/messages`, label: "Messages", icon: "message" },
    { href: `${root}/support`, label: "Safe help", icon: "help" },
  ];
}
