import type { Metadata } from "next";

// The meals page is a client component, so its title lives here.
export const metadata: Metadata = { title: "Meals" };

export default function MealsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
