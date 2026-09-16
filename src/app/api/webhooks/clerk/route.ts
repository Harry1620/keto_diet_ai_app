import { verifyWebhook } from "@clerk/nextjs/webhooks";
import { api } from "@convex/_generated/api";
import { fetchMutation } from "convex/nextjs";
import { type NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  const secret = process.env.CLERK_WEBHOOK_SIGNING_SECRET;
  if (!secret || !process.env.NEXT_PUBLIC_CONVEX_URL)
    return NextResponse.json(
      { error: "Clerk webhook integration is not configured" },
      { status: 503 },
    );

  let event: Awaited<ReturnType<typeof verifyWebhook>>;
  try {
    event = await verifyWebhook(request);
  } catch {
    return NextResponse.json({ error: "Invalid webhook signature" }, { status: 400 });
  }

  // Svix's delivery id is the retry-stable key. The payload id identifies the user,
  // and Clerk reuses it across every event about that account.
  const eventId =
    request.headers.get("svix-id") ??
    `${event.type}:${String((event.data as { id?: unknown }).id ?? "")}`;

  try {
    const result = await fetchMutation(api.webhooks.clerk.applyClerkEvent, {
      secret,
      eventId,
      eventType: event.type,
      dataJson: JSON.stringify(event.data),
    });
    // A rejected payload will not become valid on redelivery, so it is not a 5xx.
    if (result.status === "failed")
      return NextResponse.json({ error: result.message }, { status: 422 });
    return NextResponse.json({ accepted: true, eventId, status: result.status }, { status: 202 });
  } catch {
    // Clerk retries on 5xx, which is what an unreachable or erroring Convex needs.
    return NextResponse.json({ error: "Could not record the event" }, { status: 500 });
  }
}
