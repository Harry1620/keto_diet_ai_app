"use client";

import { useUser } from "@clerk/nextjs";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { PageHeading } from "@/components/ui/page-heading";

function GreetingHeading({ name }: { name?: string }) {
  const [greeting, setGreeting] = useState("Hello");

  useEffect(() => {
    const updateGreeting = () => {
      const hour = new Date().getHours();
      setGreeting(hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening");
    };

    updateGreeting();
    const interval = window.setInterval(updateGreeting, 60_000);
    window.addEventListener("focus", updateGreeting);

    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", updateGreeting);
    };
  }, []);

  return (
    <PageHeading
      title={`${greeting}${name ? `, ${name}` : ""}.`}
      description="Your routine, signals, and private reflections in one quiet place."
      actions={
        <Button className="dark:text-paper" render={<Link href="/personal/mental" />}>
          Daily reflection
        </Button>
      }
    />
  );
}

function SignedInGreeting() {
  const { user } = useUser();
  const name = user?.firstName?.trim() || user?.username?.trim() || undefined;

  return <GreetingHeading name={name} />;
}

export function PersonalGreeting() {
  return process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY ? <SignedInGreeting /> : <GreetingHeading />;
}
