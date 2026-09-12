import { z } from "zod";

export const mealSlots = ["Breakfast", "Lunch", "Dinner"] as const;
export const mealSchema = z.object({
  name: z.string().trim().min(1, "Add a meal name.").max(120),
  ingredients: z.array(z.string().trim().min(1).max(80)).max(30),
  nutrition: z.string().trim().max(300),
});
export type Meal = z.infer<typeof mealSchema>;

export function dateKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function weekStart(date = new Date()) {
  const monday = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12);
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  return dateKey(monday);
}

export function dayAt(start: string, offset: number) {
  const date = new Date(`${start}T12:00:00`);
  date.setDate(date.getDate() + offset);
  return date;
}

export const weekKeySchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((value) => {
    const date = new Date(`${value}T12:00:00`);
    return !Number.isNaN(date.getTime()) && dateKey(date) === value && date.getDay() === 1;
  }, "Choose a valid week beginning on Monday.");

export const nutritionWeekSchema = z.object({
  days: z.array(z.array(mealSchema.nullable()).length(3)).length(7),
  notes: z.string().max(2000),
  checked: z.array(z.string().max(80)).max(630),
});
export type NutritionWeek = z.infer<typeof nutritionWeekSchema>;

// Illustrative meal ideas, not personalized recommendations or calculated nutrient values.
export const mealIdeas: Meal[] = [
  {
    name: "Spinach & mushroom omelette",
    ingredients: ["Eggs", "Spinach", "Mushrooms", "Olive oil"],
    nutrition: "Eggs provide protein and fat. Spinach and mushrooms add vegetables.",
  },
  {
    name: "Yogurt with walnuts & seeds",
    ingredients: ["Plain yogurt", "Walnuts", "Chia seeds"],
    nutrition: "Yogurt provides protein. Walnuts and chia seeds contribute fats and fibre.",
  },
  {
    name: "Paneer & cucumber salad",
    ingredients: ["Paneer", "Cucumber", "Lettuce", "Olive oil", "Lemon"],
    nutrition: "Paneer provides protein and fat, with cucumber and leafy greens alongside.",
  },
  {
    name: "Tofu with sautéed greens",
    ingredients: ["Tofu", "Spinach", "Broccoli", "Olive oil"],
    nutrition: "Tofu provides plant protein. Greens add fibre; olive oil adds fat.",
  },
  {
    name: "Lemon chicken & roasted vegetables",
    ingredients: ["Chicken", "Courgette", "Broccoli", "Lemon", "Olive oil"],
    nutrition: "Chicken provides protein, with vegetables and olive oil alongside.",
  },
  {
    name: "Salmon with green beans",
    ingredients: ["Salmon", "Green beans", "Lemon", "Olive oil"],
    nutrition: "Salmon provides protein and fat. Green beans add vegetables and fibre.",
  },
  {
    name: "Avocado & eggs on toast",
    ingredients: ["Avocado", "Eggs", "Wholegrain bread", "Lemon"],
    nutrition: "Eggs provide protein, avocado adds fat, and toast provides carbohydrates.",
  },
  {
    name: "Chickpea & herb bowl",
    ingredients: ["Chickpeas", "Cucumber", "Parsley", "Lemon", "Olive oil"],
    nutrition: "Chickpeas provide carbohydrates, plant protein and fibre.",
  },
];

export function emptyWeek(): NutritionWeek {
  return { days: Array.from({ length: 7 }, () => [null, null, null]), notes: "", checked: [] };
}

export function sampleWeek(): NutritionWeek {
  const combinations = [
    [0, 2, 4],
    [1, 7, 3],
    [6, 2, 5],
    [0, 3, 4],
    [1, 7, 5],
    [6, 2, 3],
    [0, 7, 4],
  ];
  return {
    days: combinations.map((day) =>
      day.map((index) => ({ ...mealIdeas[index], ingredients: [...mealIdeas[index].ingredients] })),
    ),
    notes: "",
    checked: [],
  };
}

export function groceryList(week: NutritionWeek) {
  const ingredients = new Map<string, { key: string; name: string; meals: number }>();
  for (const meal of week.days.flat()) {
    const seen = new Set<string>();
    for (const ingredient of meal?.ingredients ?? []) {
      const name = ingredient.trim();
      const key = name.toLocaleLowerCase("en");
      if (!name || seen.has(key)) continue;
      seen.add(key);
      const current = ingredients.get(key);
      ingredients.set(key, { key, name: current?.name ?? name, meals: (current?.meals ?? 0) + 1 });
    }
  }
  return [...ingredients.values()].sort((a, b) => a.name.localeCompare(b.name));
}

export function replaceMeal(
  week: NutritionWeek,
  day: number,
  slot: number,
  meal: Meal | null,
): NutritionWeek {
  const next = {
    ...week,
    days: week.days.map((meals, index) =>
      index === day ? meals.map((old, position) => (position === slot ? meal : old)) : meals,
    ),
  };
  const keys = new Set(groceryList(next).map((item) => item.key));
  return { ...next, checked: next.checked.filter((key) => keys.has(key)) };
}
