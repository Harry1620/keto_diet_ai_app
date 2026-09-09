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

export interface WeeklyMealDay {
  id: string;
  day: string;
  date: string;
  isHighlightedDay?: boolean;
  breakfast: {
    name: string;
    isHighlighted?: boolean;
    hasSwap?: boolean;
    calories: number;
    carbs: number;
    protein: number;
    fat: number;
  };
  dinner: {
    name: string;
    isHighlighted?: boolean;
    hasSwap?: boolean;
    calories: number;
    carbs: number;
    protein: number;
    fat: number;
  };
}

export const initialWeeklySchedule: WeeklyMealDay[] = [
  {
    id: "mon",
    day: "Mon",
    date: "Sep 2",
    breakfast: {
      name: "Paneer bhurji",
      isHighlighted: true,
      hasSwap: true,
      calories: 340,
      carbs: 4,
      protein: 22,
      fat: 26,
    },
    dinner: {
      name: "Palak Paneer bowl",
      isHighlighted: true,
      calories: 420,
      carbs: 6,
      protein: 24,
      fat: 32,
    },
  },
  {
    id: "tue",
    day: "Tue",
    date: "Sep 3",
    breakfast: {
      name: "Chia coconut bowl",
      isHighlighted: false,
      calories: 310,
      carbs: 5,
      protein: 12,
      fat: 25,
    },
    dinner: {
      name: "Tofu coconut curry",
      isHighlighted: false,
      calories: 390,
      carbs: 7,
      protein: 20,
      fat: 30,
    },
  },
  {
    id: "wed",
    day: "Wed",
    date: "Sep 4",
    isHighlightedDay: true,
    breakfast: {
      name: "Mushroom omelette",
      isHighlighted: false,
      calories: 320,
      carbs: 3,
      protein: 21,
      fat: 24,
    },
    dinner: {
      name: "Fish coconut stew",
      isHighlighted: false,
      calories: 440,
      carbs: 5,
      protein: 36,
      fat: 28,
    },
  },
  {
    id: "thu",
    day: "Thu",
    date: "Sep 5",
    breakfast: {
      name: "Tofu scramble",
      isHighlighted: false,
      calories: 290,
      carbs: 4,
      protein: 19,
      fat: 21,
    },
    dinner: {
      name: "Zucchini paneer",
      isHighlighted: false,
      calories: 380,
      carbs: 6,
      protein: 23,
      fat: 29,
    },
  },
  {
    id: "fri",
    day: "Fri",
    date: "Sep 6",
    breakfast: {
      name: "Yogurt flax bowl",
      isHighlighted: false,
      calories: 280,
      carbs: 6,
      protein: 18,
      fat: 20,
    },
    dinner: {
      name: "Broccoli almond curry",
      isHighlighted: true,
      calories: 410,
      carbs: 8,
      protein: 17,
      fat: 33,
    },
  },
  {
    id: "sat",
    day: "Sat",
    date: "Sep 7",
    breakfast: {
      name: "Avocado bowl",
      isHighlighted: false,
      calories: 350,
      carbs: 4,
      protein: 14,
      fat: 31,
    },
    dinner: {
      name: "Eggplant masala",
      isHighlighted: false,
      calories: 360,
      carbs: 7,
      protein: 15,
      fat: 28,
    },
  },
  {
    id: "sun",
    day: "Sun",
    date: "Sep 8",
    breakfast: {
      name: "Paneer salad",
      isHighlighted: true,
      calories: 330,
      carbs: 5,
      protein: 21,
      fat: 25,
    },
    dinner: {
      name: "Tempeh stir fry",
      isHighlighted: false,
      calories: 390,
      carbs: 6,
      protein: 28,
      fat: 26,
    },
  },
];

export interface KetoRecipeOption {
  id: string;
  name: string;
  slot: "breakfast" | "dinner" | "both";
  category: string;
  prepTime: string;
  calories: number;
  carbs: number;
  protein: number;
  fat: number;
  description: string;
  ingredients: string[];
}

export const ketoRecipeCatalog: KetoRecipeOption[] = [
  {
    id: "rec_paneer_bhurji",
    name: "Paneer bhurji",
    slot: "breakfast",
    category: "High Protein",
    prepTime: "12 min",
    calories: 340,
    carbs: 4,
    protein: 22,
    fat: 26,
    description: "Spiced scrambled cottage cheese with tomatoes, turmeric, and cumin seeds.",
    ingredients: ["200g Paneer", "Green chilies", "Onion", "Tomatoes", "Ghee", "Turmeric"],
  },
  {
    id: "rec_chia_bowl",
    name: "Chia coconut bowl",
    slot: "breakfast",
    category: "Quick Prep",
    prepTime: "5 min",
    calories: 310,
    carbs: 5,
    protein: 12,
    fat: 25,
    description: "Soaked black chia seeds with unsweetened coconut cream and toasted almonds.",
    ingredients: ["Chia seeds", "Coconut milk", "Toasted almonds", "Cinnamon", "Vanilla extract"],
  },
  {
    id: "rec_mushroom_omelette",
    name: "Mushroom omelette",
    slot: "breakfast",
    category: "Classic Keto",
    prepTime: "10 min",
    calories: 320,
    carbs: 3,
    protein: 21,
    fat: 24,
    description:
      "Fluffy pasture-raised eggs folded with sautéed cremini mushrooms and fresh herbs.",
    ingredients: [
      "3 Pasture eggs",
      "Cremini mushrooms",
      "Grass-fed butter",
      "Chives",
      "Black pepper",
    ],
  },
  {
    id: "rec_tofu_scramble",
    name: "Tofu scramble",
    slot: "breakfast",
    category: "Plant-Based",
    prepTime: "10 min",
    calories: 290,
    carbs: 4,
    protein: 19,
    fat: 21,
    description:
      "Crumbled organic firm tofu infused with nutritional yeast, spinach, and avocado oil.",
    ingredients: [
      "Organic firm tofu",
      "Baby spinach",
      "Nutritional yeast",
      "Avocado oil",
      "Garlic",
    ],
  },
  {
    id: "rec_yogurt_flax",
    name: "Yogurt flax bowl",
    slot: "breakfast",
    category: "Gut Health",
    prepTime: "4 min",
    calories: 280,
    carbs: 6,
    protein: 18,
    fat: 20,
    description: "Full-fat Greek yogurt topped with freshly ground golden flaxseeds and walnuts.",
    ingredients: ["Full-fat Greek yogurt", "Golden flaxseed", "Walnuts", "Ceylon cinnamon"],
  },
  {
    id: "rec_avocado_bowl",
    name: "Avocado bowl",
    slot: "breakfast",
    category: "Healthy Fats",
    prepTime: "6 min",
    calories: 350,
    carbs: 4,
    protein: 14,
    fat: 31,
    description: "Ripe Hass avocado diced with hemp hearts, olive oil drizzle, and sea salt.",
    ingredients: [
      "1 Whole Hass avocado",
      "Hemp hearts",
      "Extra virgin olive oil",
      "Flaky sea salt",
      "Lemon juice",
    ],
  },
  {
    id: "rec_paneer_salad",
    name: "Paneer salad",
    slot: "breakfast",
    category: "High Protein",
    prepTime: "8 min",
    calories: 330,
    carbs: 5,
    protein: 21,
    fat: 25,
    description: "Crispy pan-seared paneer cubes served on mixed microgreens and pumpkin seeds.",
    ingredients: [
      "Pan-seared paneer",
      "Arugula & spinach",
      "Pumpkin seeds",
      "Cold-pressed mustard oil",
    ],
  },
  {
    id: "rec_keto_pancakes",
    name: "Almond flour pancakes",
    slot: "breakfast",
    category: "Special Keto",
    prepTime: "15 min",
    calories: 360,
    carbs: 5,
    protein: 16,
    fat: 29,
    description: "Low-carb fluffy almond flour pancakes served with grass-fed butter.",
    ingredients: ["Almond flour", "Free-range eggs", "Almond milk", "Baking powder", "Butter"],
  },
  {
    id: "rec_palak_paneer",
    name: "Palak Paneer bowl",
    slot: "dinner",
    category: "Hearty Dinner",
    prepTime: "20 min",
    calories: 420,
    carbs: 6,
    protein: 24,
    fat: 32,
    description:
      "Creamy pureed spinach curry with pan-fried cottage cheese cubes and whole garam spices.",
    ingredients: ["Fresh baby spinach", "Paneer", "Ghee", "Ginger garlic paste", "Garam masala"],
  },
  {
    id: "rec_tofu_curry",
    name: "Tofu coconut curry",
    slot: "dinner",
    category: "Plant-Based",
    prepTime: "18 min",
    calories: 390,
    carbs: 7,
    protein: 20,
    fat: 30,
    description:
      "Aromatic coconut milk simmered with organic tofu, bell peppers, and fresh cilantro.",
    ingredients: [
      "Firm tofu",
      "Rich coconut milk",
      "Green curry paste",
      "Bell pepper",
      "Coriander",
    ],
  },
  {
    id: "rec_fish_stew",
    name: "Fish coconut stew",
    slot: "dinner",
    category: "Seafood Keto",
    prepTime: "22 min",
    calories: 440,
    carbs: 5,
    protein: 36,
    fat: 28,
    description:
      "Wild-caught white fish gently poached in turmeric-infused coconut broth and curry leaves.",
    ingredients: ["Wild white fish", "Coconut milk", "Curry leaves", "Turmeric", "Mustard seeds"],
  },
  {
    id: "rec_zucchini_paneer",
    name: "Zucchini paneer",
    slot: "dinner",
    category: "Low Carb",
    prepTime: "14 min",
    calories: 380,
    carbs: 6,
    protein: 23,
    fat: 29,
    description:
      "Spiralized zucchini ribbon stir-fry tossed with golden paneer cubes and crushed walnuts.",
    ingredients: ["Fresh zucchini", "Paneer", "Olive oil", "Garlic flakes", "Crushed walnuts"],
  },
  {
    id: "rec_broccoli_almond",
    name: "Broccoli almond curry",
    slot: "dinner",
    category: "Antioxidant Rich",
    prepTime: "16 min",
    calories: 410,
    carbs: 8,
    protein: 17,
    fat: 33,
    description: "Charred broccoli florets cooked in a smooth almond and coconut gravy.",
    ingredients: ["Broccoli crowns", "Almond paste", "Coconut milk", "Cumin seeds", "Ghee"],
  },
  {
    id: "rec_eggplant_masala",
    name: "Eggplant masala",
    slot: "dinner",
    category: "Classic Keto",
    prepTime: "20 min",
    calories: 360,
    carbs: 7,
    protein: 15,
    fat: 28,
    description:
      "Roasted eggplant cooked with crushed roasted peanuts, sesame seeds, and tamarind.",
    ingredients: [
      "Eggplant (Aubergine)",
      "Roasted peanuts",
      "Sesame seeds",
      "Coconut oil",
      "Spices",
    ],
  },
  {
    id: "rec_tempeh_stirfry",
    name: "Tempeh stir fry",
    slot: "dinner",
    category: "High Protein",
    prepTime: "15 min",
    calories: 390,
    carbs: 6,
    protein: 28,
    fat: 26,
    description:
      "Crisp organic fermented tempeh cubes sautéed with green beans and sesame ginger sauce.",
    ingredients: ["Organic tempeh", "French beans", "Toasted sesame oil", "Ginger", "Tamari"],
  },
  {
    id: "rec_grilled_salmon",
    name: "Grilled salmon asparagus",
    slot: "dinner",
    category: "Omega-3 Rich",
    prepTime: "18 min",
    calories: 480,
    carbs: 3,
    protein: 38,
    fat: 34,
    description:
      "Wild Alaskan salmon fillet seared in herb butter served alongside tender grilled asparagus.",
    ingredients: ["Wild salmon", "Fresh asparagus", "Grass-fed butter", "Fresh dill", "Lemon"],
  },
];

export interface GrocerySection {
  category: string;
  items: { id: string; name: string; amount: string }[];
}

export const initialGroceryList: GrocerySection[] = [
  {
    category: "Fresh Produce & Greens",
    items: [
      { id: "g1", name: "Fresh baby spinach", amount: "500g" },
      { id: "g2", name: "Cremini mushrooms", amount: "250g" },
      { id: "g3", name: "Hass avocados", amount: "4 whole" },
      { id: "g4", name: "Fresh zucchini", amount: "3 medium" },
      { id: "g5", name: "Broccoli crowns", amount: "2 heads" },
      { id: "g6", name: "Eggplant (small purple)", amount: "400g" },
      { id: "g7", name: "Fresh cilantro & chives", amount: "1 bunch each" },
    ],
  },
  {
    category: "Proteins & Dairy",
    items: [
      { id: "g8", name: "Artisanal Paneer / Cottage Cheese", amount: "800g" },
      { id: "g9", name: "Organic firm tofu", amount: "400g" },
      { id: "g10", name: "Pasture-raised eggs", amount: "1 dozen" },
      { id: "g11", name: "Wild-caught white fish fillets", amount: "400g" },
      { id: "g12", name: "Organic fermented tempeh", amount: "300g" },
      { id: "g13", name: "Full-fat Greek yogurt", amount: "500g" },
    ],
  },
  {
    category: "Pantry & Healthy Fats",
    items: [
      { id: "g14", name: "Full-fat coconut milk (canned)", amount: "3 cans" },
      { id: "g15", name: "Black chia seeds", amount: "200g" },
      { id: "g16", name: "Golden flaxseeds (whole)", amount: "250g" },
      { id: "g17", name: "Raw almonds & walnuts", amount: "200g each" },
      { id: "g18", name: "Hemp hearts", amount: "150g" },
      { id: "g19", name: "Grass-fed Ghee & Extra Virgin Olive Oil", amount: "Pantry staple" },
    ],
  },
  {
    category: "Spices & Flavor Anchors",
    items: [
      { id: "g20", name: "Turmeric, cumin & mustard seeds", amount: "Pantry staple" },
      { id: "g21", name: "Nutritional yeast flakes", amount: "100g" },
      { id: "g22", name: "Ceylon cinnamon & flaky sea salt", amount: "Pantry staple" },
    ],
  },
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
