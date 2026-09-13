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
const middleware = clerkMiddleware(async (auth, request) => {
  if (protectedRoute(request) && !demoRoute(request)) await auth.protect();
});

export default process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY && process.env.CLERK_SECRET_KEY
  ? middleware
  : () => NextResponse.next();

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};
