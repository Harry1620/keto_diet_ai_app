import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

const protectedRoute = createRouteMatcher([
  "/pro(.*)",
  "/client(.*)",
  "/onboarding(.*)",
  "/account(.*)",
  "/professional-setup(.*)",
]);
// The demo tours render sample data for signed-out visitors. /personal is left to
// requirePortal, which shows the demo when there is no session.
const demoRoute = createRouteMatcher([
  "/pro/demo",
  "/pro/demo/(.*)",
  "/client/demo",
  "/client/demo/(.*)",
]);
// Production serves Clerk's Frontend API from this origin under /__clerk because the
// deployment uses a Vercel domain, where Clerk cannot issue clerk.<domain> DNS records.
// The middleware forwards those requests, including the secret key header; the browser
// reads the same URL from NEXT_PUBLIC_CLERK_PROXY_URL.
const frontendApiProxy = { enabled: Boolean(process.env.NEXT_PUBLIC_CLERK_PROXY_URL) };
// Without signInUrl, auth.protect() sends signed-out visitors to Clerk's hosted page on
// accounts.dev. This keeps them on the app's own /sign-in, with the deep link they
// asked for as redirect_url so signing in returns them there.
const middleware = clerkMiddleware(
  async (auth, request) => {
    if (protectedRoute(request) && !demoRoute(request)) await auth.protect();
  },
  { frontendApiProxy, signInUrl: "/sign-in", signUpUrl: "/sign-up" },
);

export default process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY && process.env.CLERK_SECRET_KEY
  ? middleware
  : () => NextResponse.next();

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
    "/__clerk/(.*)",
  ],
};
