// Use environment variable for API URL, fallback to hosted production for reliability
const API_BASE = import.meta.env.VITE_API_URL || "https://keto-diet-api.onrender.com";

export async function analyzeReports(
  files: FileList,
  goal: string,
  foodPref: string,
  dayPreferences: Record<string, string>
) {
  const formData = new FormData();

  Array.from(files).forEach((file) =>
    formData.append("files", file)
  );

  formData.append("goal", goal);
  formData.append("food_pref", foodPref);
  formData.append("day_preferences", JSON.stringify(dayPreferences));

  const res = await fetch(`${API_BASE}/analyze`, {
    method: "POST",
    body: formData,
  });

  if (!res.ok) {
    throw new Error("Analyze failed");
  }

  return res.json();
}

export async function downloadMealPlan(
  goal: string,
  foodPref: string,
  dayPreferences: Record<string, string>
) {
  const formData = new FormData();
  formData.append("goal", goal);
  formData.append("food_pref", foodPref);
  formData.append("day_preferences", JSON.stringify(dayPreferences));

  const res = await fetch(`${API_BASE}/download-meal-plan`, {
    method: "POST",
    body: formData,
  });

  if (!res.ok) {
    throw new Error("Download failed");
  }

  const blob = await res.blob();
  const url = window.URL.createObjectURL(blob);

  const a = document.createElement("a");
  a.href = url;
  a.download = "weekly_meal_plan.pdf";
  document.body.appendChild(a);
  a.click();
  a.remove();

  window.URL.revokeObjectURL(url);
}
