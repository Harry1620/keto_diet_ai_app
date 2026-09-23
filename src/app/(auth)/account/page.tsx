import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { accountHome, requireProfile } from "@/lib/identity/server";

export const metadata: Metadata = { title: "Account" };

export default async function AccountPage() {
  const account = await requireProfile();
  if (!account) redirect("/sign-in");
  redirect(accountHome(account));
}
