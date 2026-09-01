import { verifyWebhook } from "@clerk/nextjs/webhooks";
import { type NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  if (!process.env.CLERK_WEBHOOK_SIGNING_SECRET)
    return NextResponse.json(
      { error: "Clerk webhook integration is not configured" },
      { status: 503 },
    );
  try {
    const event = await verifyWebhook(request);
    return NextResponse.json(
      { accepted: true, eventId: event.data.id, eventType: event.type },
      { status: 202 },
    );
  } catch {
    return NextResponse.json({ error: "Invalid webhook signature" }, { status: 400 });
  }
}
