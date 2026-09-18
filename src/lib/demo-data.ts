export const demoClients = [
  {
    id: "cl_aarav",
    initials: "AM",
    name: "Aarav Mehta",
    program: "Metabolic reset",
    lastCheckIn: "Today",
    readiness: 84,
    status: "On track",
  },
  {
    id: "cl_maya",
    initials: "MR",
    name: "Maya Rao",
    program: "Strength nutrition",
    lastCheckIn: "Yesterday",
    readiness: 72,
    status: "Review",
  },
  {
    id: "cl_isha",
    initials: "IK",
    name: "Isha Kapoor",
    program: "Mindful routine",
    lastCheckIn: "3 days ago",
    readiness: 61,
    status: "Needs check-in",
  },
  {
    id: "cl_rohan",
    initials: "RS",
    name: "Rohan Shah",
    program: "Endurance support",
    lastCheckIn: "4 days ago",
    readiness: 78,
    status: "On track",
  },
];

/**
 * Demo mode has no records behind it, but the portal is scoped to one client at a
 * time, so every page has to read differently per client. Keyed by demo client id:
 * engagement figures, adherence, the attention queue, plans, and which sources that
 * client's plans were drafted from.
 */
export const demoClientDetail = {
  cl_aarav: {
    engagement: [
      { label: "Weeks together", value: "11", note: "Started 4 January" },
      { label: "Check-ins logged", value: "31", note: "Last one today" },
      { label: "Plan versions", value: "3", note: "Published v3 is current" },
    ],
    adherence: { value: 84, note: "21 of 25 planned actions complete." },
    attention: [
      {
        kind: "message" as const,
        title: "Progress note received",
        detail: "16 minutes ago",
        tone: "ready" as const,
        label: "New",
      },
    ],
    plans: [
      {
        id: "pl_metabolic_reset",
        name: "Metabolic reset",
        version: "Published v3",
        updated: "Yesterday",
        status: "Published",
        phase: "Foundation phase",
        window: "September 1–28, 2026",
        sections: [
          {
            index: "01",
            title: "Meal rhythm",
            body: "Three anchored meals. Protein and vegetables first, with the listed substitutions when appetite or schedule changes.",
          },
          {
            index: "02",
            title: "Movement",
            body: "Ten minutes of comfortable walking after one main meal, four days each week.",
          },
          {
            index: "03",
            title: "Observation",
            body: "Record afternoon energy and hunger twice this week. No calorie counting required.",
          },
        ],
      },
    ],
    sources: ["src_1", "src_3", "src_5"],
  },
  cl_maya: {
    engagement: [
      { label: "Weeks together", value: "6", note: "Started 12 February" },
      { label: "Check-ins logged", value: "14", note: "Last one yesterday" },
      { label: "Plan versions", value: "4", note: "1 draft awaiting review" },
    ],
    adherence: { value: 72, note: "18 of 25 planned actions complete." },
    attention: [
      {
        kind: "plan" as const,
        title: "Draft v4 is ready for review",
        detail: "Edited 18 minutes ago",
        tone: "info" as const,
        label: "Review",
        planId: "pl_strength_nutrition",
      },
    ],
    plans: [
      {
        id: "pl_strength_nutrition",
        name: "Strength nutrition",
        version: "Draft v4",
        updated: "18 min ago",
        status: "Ready for review",
        phase: "Build phase",
        window: "September 8–October 5, 2026",
        sections: [
          {
            index: "01",
            title: "Protein distribution",
            body: "Four feeds of 30–40g, one of them inside two hours of the training session.",
          },
          {
            index: "02",
            title: "Training support",
            body: "Carbohydrate is placed around the two heaviest sessions rather than spread evenly.",
          },
          {
            index: "03",
            title: "Review note",
            body: "Waiting on your read before publishing. Nothing in this draft is visible to Maya yet.",
          },
        ],
      },
    ],
    sources: ["src_2", "src_3"],
  },
  cl_isha: {
    engagement: [
      { label: "Weeks together", value: "3", note: "Started 27 August" },
      { label: "Check-ins logged", value: "5", note: "Last one 3 days ago" },
      { label: "Plan versions", value: "2", note: "Draft v2 in progress" },
    ],
    adherence: { value: 61, note: "15 of 25 planned actions complete." },
    attention: [
      {
        kind: "check-in" as const,
        title: "Weekly check-in was missed",
        detail: "Last activity 3 days ago",
        tone: "attention" as const,
        label: "Follow up",
      },
      {
        kind: "plan" as const,
        title: "Draft v2 needs a second pass",
        detail: "Edited Monday",
        tone: "info" as const,
        label: "Review",
        planId: "pl_mindful_routine",
      },
    ],
    plans: [
      {
        id: "pl_mindful_routine",
        name: "Mindful routine",
        version: "Draft v2",
        updated: "Mon",
        status: "Draft",
        phase: "Reset phase",
        window: "September 1–21, 2026",
        sections: [
          {
            index: "01",
            title: "Evening wind-down",
            body: "Screens away 45 minutes before bed, with a written note of what is unfinished.",
          },
          {
            index: "02",
            title: "Appetite log",
            body: "Two entries a day, morning and late afternoon, on a four-point scale.",
          },
        ],
      },
    ],
    sources: ["src_4", "src_5"],
  },
  cl_rohan: {
    engagement: [
      { label: "Weeks together", value: "9", note: "Started 20 January" },
      { label: "Check-ins logged", value: "22", note: "Last one 4 days ago" },
      { label: "Plan versions", value: "5", note: "Published v5 is current" },
    ],
    adherence: { value: 78, note: "19 of 25 planned actions complete." },
    attention: [
      {
        kind: "message" as const,
        title: "Training block feedback received",
        detail: "Two days ago",
        tone: "ready" as const,
        label: "New",
      },
    ],
    plans: [
      {
        id: "pl_endurance_support",
        name: "Endurance support",
        version: "Published v5",
        updated: "Thu",
        status: "Published",
        phase: "Race preparation",
        window: "August 25–September 21, 2026",
        sections: [
          {
            index: "01",
            title: "Long session fuelling",
            body: "60g of carbohydrate an hour past the 90 minute mark, practised before race day.",
          },
          {
            index: "02",
            title: "Recovery window",
            body: "Protein and fluid within an hour of the two longest sessions each week.",
          },
          {
            index: "03",
            title: "Observation",
            body: "Note perceived effort on the final long run of each block.",
          },
        ],
      },
    ],
    sources: ["src_1", "src_2", "src_3"],
  },
};

export type DemoClientId = keyof typeof demoClientDetail;

export function demoDetail(clientId: string) {
  return demoClientDetail[clientId as DemoClientId] ?? null;
}

export const demoSources = [
  {
    id: "src_1",
    type: "PDF",
    title: "Low-carbohydrate nutrition protocol",
    detail: "38 pages · approved",
    status: "Approved",
    featured: true,
  },
  {
    id: "src_2",
    type: "URL",
    title: "Protein timing and resistance training",
    detail: "Retrieved yesterday",
    status: "In review",
  },
  {
    id: "src_3",
    type: "VIDEO",
    title: "Practical meal preparation workshop",
    detail: "42 min · transcript ready",
    status: "Approved",
  },
  {
    id: "src_4",
    type: "AUDIO",
    title: "Client adherence interview",
    detail: "18 min · private",
    status: "Processing",
  },
  {
    id: "src_5",
    type: "PDF",
    title: "Sleep and recovery reference",
    detail: "21 pages · approved",
    status: "Approved",
  },
];

export const weeklyMeals = [
  ["Mon", "Sep 2", "Paneer bhurji", "Palak Paneer bowl"],
  ["Tue", "Sep 3", "Chia coconut bowl", "Tofu coconut curry"],
  ["Wed", "Sep 4", "Mushroom omelette", "Fish coconut stew"],
  ["Thu", "Sep 5", "Tofu scramble", "Zucchini paneer"],
  ["Fri", "Sep 6", "Yogurt flax bowl", "Broccoli almond curry"],
  ["Sat", "Sep 7", "Avocado bowl", "Eggplant masala"],
  ["Sun", "Sep 8", "Paneer salad", "Tempeh stir fry"],
];

export const demoConversations = [
  {
    initials: "AM",
    name: "Aarav Mehta",
    preview: "The breakfast swap worked well.",
    time: "10:42",
    active: true,
  },
  {
    initials: "MR",
    name: "Maya Rao",
    preview: "Can we adjust tomorrow's session?",
    time: "09:15",
    active: false,
  },
  {
    initials: "IK",
    name: "Isha Kapoor",
    preview: "Check-in submitted",
    time: "Mon",
    active: false,
  },
];
