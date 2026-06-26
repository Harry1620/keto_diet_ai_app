import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Download,
  RefreshCw,
  Save,
  Send,
  Upload,
  BookPlus,
} from 'lucide-react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { useAccount } from '../../context';
import {
  ApiRequestError,
  apiBlobRequest,
  apiFormRequest,
  apiRequest,
} from '../../lib/apiClient';
import type { ClientRecord } from '../clients/types';
import type {
  AnalyzePlanResponse,
  DietType,
  Goal,
  MealType,
  ReplacementRecipe,
  StoredPlan,
  Weekday,
} from './types';
import './plan-studio.css';

const DAYS: Weekday[] = [
  'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday',
];
const MEALS: MealType[] = ['breakfast', 'lunch', 'snack', 'dinner'];

function planId(plan: StoredPlan): string {
  return plan.generated_plan_id || plan.id || '';
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

export default function PlanStudioPage() {
  const { clientId = '' } = useParams();
  const { activeOrganization, activeWorkspace } = useAccount();
  const [client, setClient] = useState<ClientRecord | null>(null);
  const [plans, setPlans] = useState<StoredPlan[]>([]);
  const [selected, setSelected] = useState<StoredPlan | null>(null);
  const [activeDay, setActiveDay] = useState<Weekday>('monday');
  const [report, setReport] = useState<File | null>(null);
  const [age, setAge] = useState('35');
  const [gender, setGender] = useState('female');
  const [height, setHeight] = useState('');
  const [weight, setWeight] = useState('');
  const [goal, setGoal] = useState<Goal>('weight_loss');
  const [dietType, setDietType] = useState<DietType>('keto_vegetarian');
  const [nonVegDays, setNonVegDays] = useState<Weekday[]>([]);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [markerReview, setMarkerReview] = useState<{
    markers: Record<string, number | null>;
    conflicts: Array<{ marker: string; values: number[] }>;
    unresolvedMarkers: string[];
  } | null>(null);
  const [markersConfirmed, setMarkersConfirmed] = useState(false);
  const [replacementRecipes, setReplacementRecipes] = useState<
    ReplacementRecipe[]
  >([]);

  const organizationId = activeOrganization?.organization.id ?? '';
  const isPatient = activeOrganization?.role === 'client';

  const load = useCallback(async () => {
    if (!organizationId || !clientId) return;
    const [clientData, planData] = await Promise.all([
      apiRequest<ClientRecord>(`/api/clients/${clientId}`),
      apiRequest<StoredPlan[]>(
        `/api/planner/plans?${new URLSearchParams({
          organization_id: organizationId,
          client_id: clientId,
        })}`,
      ),
    ]);
    setClient(clientData);
    setHeight((current) => current || clientData.height_cm?.toString() || '');
    setWeight((current) => current || clientData.weight_kg?.toString() || '');
    setPlans(planData);
    setSelected((current) => {
      const currentId = current ? planId(current) : '';
      return planData.find((plan) => planId(plan) === currentId) ?? planData[0] ?? null;
    });
  }, [clientId, organizationId]);

  useEffect(() => {
    void load().catch((caughtError) =>
      setError(caughtError instanceof Error ? caughtError.message : 'Unable to load plans'),
    );
  }, [load]);

  const currentDay = useMemo(
    () => selected?.plan.find((day) => day.day === activeDay) ?? null,
    [activeDay, selected],
  );
  const selectedDietType = selected?.diet_type ?? null;
  const selectedNonVegDaysKey = (selected?.non_veg_days ?? []).join(',');

  useEffect(() => {
    if (!selectedDietType || isPatient) {
      setReplacementRecipes([]);
      return;
    }
    const params = new URLSearchParams({
      organization_id: organizationId,
      diet_type: selectedDietType,
      day: activeDay,
      non_veg_days: JSON.stringify(
        selectedNonVegDaysKey
          ? selectedNonVegDaysKey.split(',')
          : [],
      ),
    });
    void apiRequest<ReplacementRecipe[]>(
      `/api/planner/recipes?${params.toString()}`,
    )
      .then(setReplacementRecipes)
      .catch(() => setReplacementRecipes([]));
  }, [
    activeDay,
    isPatient,
    organizationId,
    selectedDietType,
    selectedNonVegDaysKey,
  ]);

  if (!activeOrganization) return <Navigate to="/" replace />;

  async function generate(event: FormEvent) {
    event.preventDefault();
    const workspaceId = client?.workspace_id || activeWorkspace?.id;
    if (!report || !workspaceId) {
      setError('Select a patient office before generating a plan.');
      return;
    }
    setBusy('Generating plan');
    setError('');
    try {
      const formData = new FormData();
      formData.set('file', report);
      formData.set(
        'profile',
        JSON.stringify({
          age: Number(age),
          gender,
          heightCm: Number(height),
          weightKg: Number(weight),
        }),
      );
      formData.set('goal', goal);
      formData.set('diet_type', dietType);
      formData.set('non_veg_days', JSON.stringify(nonVegDays));
      formData.set('organization_id', organizationId);
      formData.set('workspace_id', workspaceId);
      formData.set('client_id', clientId);
      formData.set('markers_confirmed', String(markersConfirmed));
      const result = await apiFormRequest<AnalyzePlanResponse>(
        '/api/planner/analyze-keto',
        formData,
      );
      const created = await apiRequest<StoredPlan>(
        `/api/planner/plans/${result.generated_plan_id}`,
      );
      setSelected(created);
      await load();
      setMarkerReview(null);
      setMarkersConfirmed(false);
    } catch (caughtError) {
      if (
        caughtError instanceof ApiRequestError &&
        caughtError.body?.requires_confirmation === true
      ) {
        const validation = caughtError.body.blood_report_validation as
          | {
              conflicts?: Array<{ marker: string; values: number[] }>;
              unresolvedMarkers?: string[];
            }
          | undefined;
        setMarkerReview({
          markers:
            (caughtError.body.markers as Record<string, number | null>) ?? {},
          conflicts: validation?.conflicts ?? [],
          unresolvedMarkers: validation?.unresolvedMarkers ?? [],
        });
        setError('');
        return;
      }
      setError(caughtError instanceof Error ? caughtError.message : 'Generation failed');
    } finally {
      setBusy('');
    }
  }

  function updateMeal(
    dayName: Weekday,
    mealType: MealType,
    field: string,
    value: unknown,
  ) {
    setSelected((current) => {
      if (!current) return current;
      return {
        ...current,
        plan: current.plan.map((day) =>
          day.day !== dayName
            ? day
            : {
                ...day,
                meals: {
                  ...day.meals,
                  [mealType]: { ...day.meals[mealType], [field]: value },
                },
              },
        ),
      };
    });
  }

  async function saveDraft() {
    if (!selected) return;
    setBusy('Saving draft');
    setError('');
    try {
      const updated = await apiRequest<StoredPlan>(
        `/api/planner/plans/${planId(selected)}/draft`,
        {
          method: 'PATCH',
          body: JSON.stringify({
            plan: selected.plan,
            recommendations: selected.recommendations,
            recommended_foods: selected.recommended_foods,
            foods_to_avoid: selected.foods_to_avoid,
          }),
        },
      );
      setSelected(updated);
      await load();
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : 'Unable to save draft');
    } finally {
      setBusy('');
    }
  }

  async function regenerate() {
    if (!selected) return;
    setBusy('Regenerating');
    try {
      const updated = await apiRequest<StoredPlan>(
        `/api/planner/plans/${planId(selected)}/regenerate`,
        { method: 'POST', body: '{}' },
      );
      setSelected(updated);
      await load();
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : 'Unable to regenerate');
    } finally {
      setBusy('');
    }
  }

  async function release() {
    if (!selected) return;
    const overrideReason = selected.validation.errors.length
      ? window.prompt('Record the clinical reason for overriding validation errors:')
      : '';
    if (selected.validation.errors.length && !overrideReason) return;
    setBusy('Releasing');
    try {
      const updated = await apiRequest<StoredPlan>(
        `/api/planner/plans/${planId(selected)}/release`,
        {
          method: 'POST',
          body: JSON.stringify({ override_reason: overrideReason || null }),
        },
      );
      setSelected(updated);
      await load();
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : 'Unable to release');
    } finally {
      setBusy('');
    }
  }

  async function downloadPdf() {
    if (!selected) return;
    const delivery = await apiRequest<{
      signed_url: string | null;
      filename: string;
    }>(`/api/planner/plans/${planId(selected)}/pdf?delivery=signed`, {
      method: 'POST',
      body: '{}',
    });
    const blob = delivery.signed_url
      ? await fetch(delivery.signed_url).then((response) => {
          if (!response.ok) throw new Error('Unable to download signed PDF.');
          return response.blob();
        })
      : await apiBlobRequest(`/api/planner/plans/${planId(selected)}/pdf`, {
          method: 'POST',
        });
    triggerDownload(blob, delivery.filename);
  }

  async function saveMealAsRecipe(mealType: MealType) {
    if (!selected) return;
    await apiRequest(
      `/api/planner/plans/${planId(selected)}/save-meal-as-recipe`,
      {
        method: 'POST',
        body: JSON.stringify({ day: activeDay, meal_type: mealType }),
      },
    );
  }

  function replaceMeal(mealType: MealType, recipeId: string) {
    const recipe = replacementRecipes.find(
      (candidate) =>
        candidate.id === recipeId && candidate.mealType === mealType,
    );
    if (!recipe) return;
    setSelected((current) => {
      if (!current) return current;
      return {
        ...current,
        plan: current.plan.map((day) =>
          day.day !== activeDay
            ? day
            : {
                ...day,
                meals: {
                  ...day.meals,
                  [mealType]: {
                    recipeId: recipe.id,
                    sourcePath: recipe.sourcePath,
                    title: recipe.title,
                    vegetarian: recipe.vegetarian,
                    vegan: recipe.vegan,
                    nonVeg: recipe.nonVeg,
                    containsDairy: recipe.containsDairy,
                    containsEggs: recipe.containsEggs,
                    containsMeat: recipe.containsMeat,
                    containsSeafood: recipe.containsSeafood,
                    protein: recipe.protein,
                    fat: recipe.fat,
                    netCarbs: recipe.netCarbs,
                    calories: recipe.calories,
                    supports: recipe.supports,
                    conditions: recipe.conditions,
                    foods: recipe.foods ?? [],
                    ingredients: recipe.ingredients ?? [],
                    instructions: recipe.instructions ?? [],
                    portionText: recipe.portionText ?? null,
                  },
                },
              },
        ),
      };
    });
  }

  return (
    <main className="plan-studio">
      <header className="plan-studio-header">
        <div>
          <Link to={`/clients/${clientId}`}>Back to patient</Link>
          <span>Clinical meal planning</span>
          <h1>{client?.full_name || client?.email || 'Patient plan'}</h1>
        </div>
        {selected && (
          <div className="plan-status-block">
            <span className={`plan-status plan-${selected.status}`}>{selected.status}</span>
            <small>Version {selected.version}</small>
          </div>
        )}
      </header>

      {error && <p className="plan-studio-alert">{error}</p>}

      {!isPatient && (
        <section className="plan-generation">
          <div>
            <span>New analysis</span>
            <h2>Generate from a blood report</h2>
          </div>
          <form onSubmit={(event) => void generate(event)}>
            <label>Age<input type="number" min="18" max="100" value={age} onChange={(event) => setAge(event.target.value)} required /></label>
            <label>Gender<select value={gender} onChange={(event) => setGender(event.target.value)}><option value="female">Female</option><option value="male">Male</option><option value="other">Other</option></select></label>
            <label>Height (cm)<input type="number" value={height} onChange={(event) => setHeight(event.target.value)} required /></label>
            <label>Weight (kg)<input type="number" value={weight} onChange={(event) => setWeight(event.target.value)} required /></label>
            <label>Goal<select value={goal} onChange={(event) => setGoal(event.target.value as Goal)}><option value="weight_loss">Weight loss</option><option value="weight_gain">Weight gain</option><option value="maintenance">Maintenance</option></select></label>
            <label>Diet<select value={dietType} onChange={(event) => setDietType(event.target.value as DietType)}><option value="keto_vegetarian">Keto vegetarian</option><option value="keto_vegan">Keto vegan</option><option value="keto_non_vegetarian">Keto non-vegetarian</option></select></label>
            {dietType === 'keto_non_vegetarian' && (
              <fieldset>
                <legend>Non-veg days</legend>
                {DAYS.map((day) => <label key={day}><input type="checkbox" checked={nonVegDays.includes(day)} onChange={() => setNonVegDays((current) => current.includes(day) ? current.filter((item) => item !== day) : [...current, day])} />{day.slice(0, 3)}</label>)}
              </fieldset>
            )}
            <label className="plan-report-upload"><Upload size={16} />Digital blood report PDF<input type="file" accept=".pdf" onChange={(event) => setReport(event.target.files?.[0] ?? null)} required /></label>
            {markerReview && (
              <div className="marker-confirmation">
                <strong>Review extracted markers</strong>
                <div>
                  {Object.entries(markerReview.markers)
                    .filter(([, value]) => value !== null)
                    .map(([key, value]) => (
                      <span key={key}>{key.replaceAll('_', ' ')}: {value}</span>
                    ))}
                </div>
                {markerReview.conflicts.length > 0 && (
                  <p>
                    Conflicts: {markerReview.conflicts
                      .map((item) => `${item.marker} (${item.values.join(', ')})`)
                      .join('; ')}
                  </p>
                )}
                <label>
                  <input
                    type="checkbox"
                    checked={markersConfirmed}
                    onChange={(event) => setMarkersConfirmed(event.target.checked)}
                  />
                  I reviewed these values and want to generate the draft.
                </label>
              </div>
            )}
            <button type="submit" disabled={Boolean(busy)}>{busy || 'Generate draft'}</button>
          </form>
        </section>
      )}

      <section className="plan-history">
        <span>Versions</span>
        <div>
          {plans.map((plan) => (
            <button type="button" className={planId(plan) === (selected && planId(selected)) ? 'active' : ''} onClick={() => setSelected(plan)} key={planId(plan)}>
              v{plan.version} · {plan.status}
            </button>
          ))}
          {plans.length === 0 && <p>No plans available.</p>}
        </div>
      </section>

      {selected && (
        <section className="plan-editor">
          <div className="plan-day-tabs">
            {DAYS.map((day) => <button type="button" className={day === activeDay ? 'active' : ''} onClick={() => setActiveDay(day)} key={day}>{day.slice(0, 3)}</button>)}
          </div>

          <div className="plan-editor-heading">
            <div><span>{activeDay}</span><h2>{currentDay?.totals.calories ?? 0} kcal · {currentDay?.totals.netCarbs ?? 0}g net carbs</h2></div>
            <div className={selected.validation.keto_compliant ? 'validation-ok' : 'validation-warning'}>
              {selected.validation.keto_compliant ? 'Validated' : `${selected.validation.errors.length} validation issue(s)`}
            </div>
          </div>

          <div className="meal-editor-list">
            {currentDay && MEALS.map((mealType) => {
              const meal = currentDay.meals[mealType];
              return (
                <article key={mealType}>
                  <header><span>{mealType}</span>{!isPatient && <button type="button" title="Save as organization recipe" onClick={() => void saveMealAsRecipe(mealType)}><BookPlus size={16} /></button>}</header>
                  {isPatient ? (
                    <div className="patient-meal"><h3>{meal.title}</h3><p>{meal.calories} kcal · P {meal.protein}g · F {meal.fat}g · NC {meal.netCarbs}g</p>{meal.ingredients?.length ? <ul>{meal.ingredients.map((ingredient, index) => <li key={index}>{ingredient.quantity} {ingredient.item}</li>)}</ul> : null}</div>
                  ) : (
                    <div className="meal-fields">
                      <label className="meal-wide">
                        Replace from approved recipes
                        <select
                          value=""
                          onChange={(event) =>
                            replaceMeal(mealType, event.target.value)
                          }
                        >
                          <option value="">Choose a replacement</option>
                          {replacementRecipes
                            .filter(
                              (recipe) => recipe.mealType === mealType,
                            )
                            .map((recipe) => (
                              <option value={recipe.id} key={recipe.id}>
                                {recipe.title} · {recipe.netCarbs}g net carbs
                              </option>
                            ))}
                        </select>
                      </label>
                      <label className="meal-title">Meal name<input value={meal.title} onChange={(event) => updateMeal(activeDay, mealType, 'title', event.target.value)} /></label>
                      <label>Calories<input type="number" value={meal.calories} onChange={(event) => updateMeal(activeDay, mealType, 'calories', Number(event.target.value))} /></label>
                      <label>Protein<input type="number" value={meal.protein} onChange={(event) => updateMeal(activeDay, mealType, 'protein', Number(event.target.value))} /></label>
                      <label>Fat<input type="number" value={meal.fat} onChange={(event) => updateMeal(activeDay, mealType, 'fat', Number(event.target.value))} /></label>
                      <label>Net carbs<input type="number" value={meal.netCarbs} onChange={(event) => updateMeal(activeDay, mealType, 'netCarbs', Number(event.target.value))} /></label>
                      <label className="meal-wide">Portion<input value={meal.portionText ?? ''} onChange={(event) => updateMeal(activeDay, mealType, 'portionText', event.target.value)} /></label>
                      <label className="meal-wide">Ingredients<textarea value={(meal.ingredients ?? []).map((item) => `${item.quantity}|${item.item}`).join('\n')} onChange={(event) => updateMeal(activeDay, mealType, 'ingredients', event.target.value.split('\n').filter(Boolean).map((line) => { const [quantity, ...item] = line.split('|'); return { quantity: quantity.trim(), item: item.join('|').trim() }; }))} /></label>
                      <label className="meal-wide">Instructions<textarea value={(meal.instructions ?? []).join('\n')} onChange={(event) => updateMeal(activeDay, mealType, 'instructions', event.target.value.split('\n').filter(Boolean))} /></label>
                    </div>
                  )}
                </article>
              );
            })}
          </div>

          <div className="plan-guidance">
            <label>Dietitian recommendations<textarea readOnly={isPatient} value={selected.recommendations || ''} onChange={(event) => setSelected({ ...selected, recommendations: event.target.value })} /></label>
            <label>Recommended foods<textarea readOnly={isPatient} value={(selected.recommended_foods || []).join('\n')} onChange={(event) => setSelected({ ...selected, recommended_foods: event.target.value.split('\n').filter(Boolean) })} /></label>
            <label>Foods to avoid<textarea readOnly={isPatient} value={(selected.foods_to_avoid || []).join('\n')} onChange={(event) => setSelected({ ...selected, foods_to_avoid: event.target.value.split('\n').filter(Boolean) })} /></label>
          </div>

          <footer className="plan-studio-actions">
            {!isPatient && selected.status === 'draft' && <><button type="button" onClick={() => void regenerate()}><RefreshCw size={16} />Regenerate</button><button type="button" onClick={() => void saveDraft()}><Save size={16} />Save version</button><button type="button" className="release-action" onClick={() => void release()}><Send size={16} />Release to patient</button></>}
            {(selected.status === 'released' || !isPatient) && <button type="button" onClick={() => void downloadPdf()}><Download size={16} />Download PDF</button>}
          </footer>
        </section>
      )}
    </main>
  );
}
