import type { Metadata } from "next";
import "@fontsource-variable/manrope";
import { PlatformProvider } from "@/components/providers/platform-provider";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Nourish", template: "%s · Nourish" },
  description: "Personal wellness tools and evidence-backed professional care planning.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <PlatformProvider>{children}</PlatformProvider>
      </body>
    </html>
  );
}
