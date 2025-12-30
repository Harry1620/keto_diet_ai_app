const API_BASE = "http://127.0.0.1:8000";

export async function analyzeReports(
  files: FileList,
  goal: string,
  foodPref: string,
  dayPreferences: Record<string, string>
) {
  const formData = new FormData();
  Array.from(files).forEach((file) => formData.append("files", file));

  formData.append(
    "day_preferences",
    JSON.stringify(dayPreferences)
  );

  const res = await fetch(
    `${API_BASE}/analyze?goal=${encodeURIComponent(
      goal
    )}&food_pref=${encodeURIComponent(foodPref)}`,
    {
      method: "POST",
      body: formData,
    }
  );

  if (!res.ok) throw new Error("Analyze failed");
  return res.json();
}


export async function downloadMealPlan(
  goal: string,
  foodPref: string,
  dayPreferences: Record<string, string>
) {
  const res = await fetch(
    `${API_BASE}/download-meal-plan?goal=${goal}&food_pref=${foodPref}`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(dayPreferences),
    }
  );

  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "meal_plan.pdf";
  a.click();
  URL.revokeObjectURL(url);
}
