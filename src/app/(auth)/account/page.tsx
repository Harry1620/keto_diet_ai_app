import { redirect } from "next/navigation";
import { accountHome, requireProfile } from "@/lib/identity/server";

export default async function AccountPage() {
  const account = await requireProfile();
  if (!account) redirect("/sign-in");
  redirect(accountHome(account));
}
