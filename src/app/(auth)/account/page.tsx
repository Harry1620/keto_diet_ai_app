import { redirect } from "next/navigation";
import { requireProfile } from "@/lib/identity/server";

export default async function AccountPage() {
  const account = await requireProfile();
  if (!account) redirect("/sign-in");
  if (account.user.profile?.role === "trainer") redirect("/onboarding");
  if (account.user.profile?.role === "professional")
    redirect(account.workspaces[0] ? `/pro/${account.workspaces[0].slug}` : "/professional-setup");
  if (account.user.profile?.role === "client")
    redirect(account.relationships[0] ? `/client/${account.relationships[0]._id}` : "/onboarding");
  redirect("/personal");
}
