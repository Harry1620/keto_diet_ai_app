import { ClipboardCheck, HeartPulse, type LucideIcon } from "lucide-react";

export type MentalToolId = "checkin" | "relief";

export type MentalTool = {
  id: MentalToolId;
  icon: LucideIcon;
  title: string;
  description: string;
  badge: string;
  action: string;
};

/** The two tools this page offers, shown on the menu and inside the intro. */
export const MENTAL_TOOLS: MentalTool[] = [
  {
    id: "checkin",
    icon: ClipboardCheck,
    title: "Weekly check-in",
    description:
      "Answer a short wellness questionnaire and get a summary with self-care suggestions.",
    badge: "About 3 minutes",
    action: "Start check-in",
  },
  {
    id: "relief",
    icon: HeartPulse,
    title: "Quick relief",
    description:
      "Pick how you feel, then follow a guided breathing, grounding, movement, journaling, or mindfulness exercise.",
    badge: "Help right now",
    action: "Find an exercise",
  },
];
