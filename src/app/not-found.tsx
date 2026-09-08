import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="grid min-h-screen place-items-center content-center p-10 text-center">
      <p className="font-[750] text-leaf">Page not found</p>
      <h1 className="mb-[25px] mt-2.5 max-w-[18ch] text-[clamp(2.2rem,6vw,5rem)] leading-none tracking-[-0.04em]">
        This path is not part of your Nourish workspace.
      </h1>
      <Button render={<Link href="/" />}>Return home</Button>
    </main>
  );
}
