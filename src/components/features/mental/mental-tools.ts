export type MentalToolId = "checkin" | "relief";

export type MentalTool = {
  id: MentalToolId;
  title: string;
  description: string;
  duration: string;
  action: string;
};

/** The two tools this page offers, shown on the menu and inside the intro. */
export const MENTAL_TOOLS: MentalTool[] = [
  {
    id: "checkin",
    title: "Weekly check-in",
    description:
      "Answer a short wellness questionnaire and get a summary with self-care suggestions.",
    duration: "About 3 minutes",
    action: "Start check-in",
  },
  {
    id: "relief",
    title: "Quick relief",
    description:
      "Pick how you feel, then follow a guided breathing, grounding, movement, journaling, or mindfulness exercise.",
    duration: "1 to 5 minutes",
    action: "Find an exercise",
  },
];
