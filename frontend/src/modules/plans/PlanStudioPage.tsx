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
  ReplacementRecipePage,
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
  const organizationRoot = activeOrganization
    ? `/orgs/${activeOrganization.organization.slug}`
    : '';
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
  const [coverageRecovery, setCoverageRecovery] = useState<{
    missingMealTypes: string[];
    aiAvailable: boolean;
  } | null>(null);
  const [markerReview, setMarkerReview] = useState<{
    markers: Record<string, number | null>;
    conflicts: Array<{ marker: string; values: number[] }>;
    unresolvedMarkers: string[];
  } | null>(null);
  const [markersConfirmed, setMarkersConfirmed] = useState(false);
  const [replacementRecipes, setReplacementRecipes] = useState<
    ReplacementRecipe[]
  >([]);
  const [activeVariant, setActiveVariant] = useState<'vault' | 'ai'>('vault');

  const organizationId = activeOrganization?.organization.id ?? '';
  const isPatient = false;

  const load = useCallback(async () => {
    if (!organizationId || !clientId) return;
    const [clientData, planData] = await Promise.all([
      apiRequest<ClientRecord>(`/api/organizations/${activeOrganization!.organization.id}/clients/${clientId}`),
      apiRequest<StoredPlan[]>(
        `/api/organizations/${activeOrganization!.organization.id}/clients/${clientId}/plans`,
      ),
    ]);
    setClient(clientData);
    setHeight((current) => current || clientData.height_cm?.toString() || '');
    setWeight((current) => current || clientData.weight_kg?.toString() || '');
    setPlans(planData);
    setSelected((current) => {
      const currentId = current ? planId(current) : '';
      return (
        planData.find((plan) => planId(plan) === currentId) ??
        planData.find((plan) => plan.plan_variant === activeVariant) ??
        planData[0] ??
        null
      );
    });
  }, [activeOrganization, activeVariant, clientId, organizationId]);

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
    if (!selected) return;
    const params = new URLSearchParams({
      day: activeDay,
      meal_type: MEALS.join(','),
      include_drafts: String(selected.plan_variant === 'ai'),
      limit: '100',
    });
    void Promise.all(
      MEALS.map((mealType) => {
        params.set('meal_type', mealType);
        return apiRequest<ReplacementRecipePage>(
          `/api/planner/plans/${planId(selected)}/replacements?${params.toString()}`,
        );
      }),
    )
      .then((pages) => setReplacementRecipes(pages.flatMap((page) => page.items)))
      .catch(() => setReplacementRecipes([]));
  }, [
    activeDay,
    isPatient,
    organizationId,
    selectedDietType,
    selectedNonVegDaysKey,
    selected,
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
    setCoverageRecovery(null);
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
      setActiveVariant('vault');
      const created = await apiRequest<StoredPlan>(
        `/api/planner/plans/${result.vaultPlan.planId || result.generated_plan_id}`,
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
      if (
        caughtError instanceof ApiRequestError &&
        caughtError.body?.code === 'KNOWLEDGE_COVERAGE_GAP'
      ) {
        setCoverageRecovery({
          missingMealTypes: Array.isArray(caughtError.body.missing_meal_types)
            ? caughtError.body.missing_meal_types.map(String)
            : [],
          aiAvailable: caughtError.body.ai_recipe_generation_available === true,
        });
        setError('');
        return;
      }
      setError(caughtError instanceof Error ? caughtError.message : 'Generation failed');
    } finally {
      setBusy('');
    }
  }

  function updatePortion(dayName: Weekday, mealType: MealType, multiplier: number) {
    setSelected((current) => {
      if (!current) return current;
      return {
        ...current,
        plan: current.plan.map((day) =>
          day.day !== dayName
            ? day
            : (() => {
                const meal = day.meals[mealType];
                const previous = meal.portionMultiplier ?? 1;
                const scale = multiplier / previous;
                const nextMeal = {
                  ...meal,
                  portionMultiplier: multiplier,
                  protein: Math.round(meal.protein * scale * 10) / 10,
                  fat: Math.round(meal.fat * scale * 10) / 10,
                  netCarbs: Math.round(meal.netCarbs * scale * 10) / 10,
                  calories: Math.round(meal.calories * scale),
                };
                const meals = { ...day.meals, [mealType]: nextMeal };
                const values = Object.values(meals);
                return {
                  ...day,
                  meals,
                  totals: {
                    protein: Math.round(values.reduce((sum, item) => sum + item.protein, 0)),
                    fat: Math.round(values.reduce((sum, item) => sum + item.fat, 0)),
                    netCarbs: Math.round(values.reduce((sum, item) => sum + item.netCarbs, 0)),
                    calories: Math.round(values.reduce((sum, item) => sum + item.calories, 0)),
                  },
                };
              })(),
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
            expectedVersion: selected.version,
            mealChanges: selected.plan.flatMap((day) =>
              MEALS.map((mealType) => ({
                day: day.day,
                mealType,
                recipeId: day.meals[mealType].recipeId,
                portionMultiplier: day.meals[mealType].portionMultiplier ?? 1,
              })),
            ),
            recommendations: selected.recommendations,
            recommendedFoods: selected.recommended_foods,
            foodsToAvoid: selected.foods_to_avoid,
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
    const warningsAcknowledged =
      selected.validation.warnings.length === 0 ||
      window.confirm(
        `This plan has ${selected.validation.warnings.length} validation warning(s). Review and acknowledge them before release.`,
      );
    if (!warningsAcknowledged) return;
    const overrideReason = selected.validation.errors.length
      ? window.prompt('Record the clinical reason for overriding validation errors:')
      : '';
    if (selected.validation.errors.length && !overrideReason) return;
    if (overrideReason && overrideReason.trim().length < 20) {
      setError('The clinical override reason must be at least 20 characters.');
      return;
    }
    setBusy('Releasing');
    try {
      const updated = await apiRequest<StoredPlan>(
        `/api/planner/plans/${planId(selected)}/release`,
        {
          method: 'POST',
          body: JSON.stringify({
            override_reason: overrideReason || null,
            warnings_acknowledged: warningsAcknowledged,
          }),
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

  async function regenerateMeal(mealType: MealType) {
    if (!selected) return;
    setBusy(`Refreshing ${mealType}`);
    setError('');
    try {
      const updated = await apiRequest<StoredPlan>(
        `/api/planner/plans/${planId(selected)}/meals/${activeDay}/${mealType}/regenerate`,
        {
          method: 'POST',
          body: JSON.stringify({ expectedVersion: selected.version }),
        },
      );
      setSelected(updated);
      await load();
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : 'Unable to refresh meal');
    } finally {
      setBusy('');
    }
  }

  function selectVariant(variant: 'vault' | 'ai') {
    setActiveVariant(variant);
    const sameGeneration = plans.find(
      (plan) =>
        plan.plan_variant === variant &&
        plan.generation_group_id === selected?.generation_group_id &&
        plan.status !== 'superseded',
    );
    const latest = plans.find(
      (plan) => plan.plan_variant === variant && plan.status !== 'superseded',
    );
    setSelected(sameGeneration ?? latest ?? null);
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
                    portionMultiplier: 1,
                    recipeOrigin: recipe.origin ?? 'vault',
                    publicationStatus: recipe.publicationStatus ?? 'published',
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
          <Link to={`${organizationRoot}/clients/${clientId}`}>Back to patient</Link>
          <span>Clinical meal planning</span>
          <h1>{client?.full_name || client?.email || 'Patient plan'}</h1>
        </div>
        {selected && (
          <div className="plan-status-block">
            <span className={`plan-origin plan-origin-${selected.plan_variant}`}>
              {selected.plan_variant === 'vault' ? 'Vault recipe plan' : 'Claude AI plan'}
            </span>
            <span className={`plan-status plan-${selected.status}`}>{selected.status}</span>
            <small>Version {selected.version}</small>
          </div>
        )}
      </header>

      {error && <p className="plan-studio-alert">{error}</p>}

      {coverageRecovery && (
        <section className="plan-coverage-recovery">
          <div>
            <span>Vault coverage gap</span>
            <h2>Your vault needs more recipes before a safe plan can be built.</h2>
            <p>
              {coverageRecovery.missingMealTypes.length
                ? `Missing eligible choices for: ${coverageRecovery.missingMealTypes.join(', ')}.`
                : 'Published recipe coverage does not yet meet this diet’s planning requirements.'}
              {' '}Draft recipes must be reviewed and published before retrying this plan.
            </p>
          </div>
          <div>
            <Link to={`${organizationRoot}/knowledge?setup=url`}>Add recipe links</Link>
            {coverageRecovery.aiAvailable && (
              <Link className="primary" to={`${organizationRoot}/knowledge?setup=ai&diet_type=${encodeURIComponent(dietType)}`}>
                Use AI to fill missing recipes
              </Link>
            )}
          </div>
        </section>
      )}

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
            <label className="plan-report-upload"><Upload size={16} />Blood report PDF<input type="file" accept=".pdf" onChange={(event) => setReport(event.target.files?.[0] ?? null)} required /></label>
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

      {plans.length > 0 && (
        <section className="plan-variant-switch" aria-label="Plan variants">
          <button
            type="button"
            className={activeVariant === 'vault' ? 'active' : ''}
            onClick={() => selectVariant('vault')}
          >
            <strong>Vault recipe plan</strong>
            <span>Approved organization recipes</span>
          </button>
          <button
            type="button"
            className={activeVariant === 'ai' ? 'active' : ''}
            onClick={() => selectVariant('ai')}
            disabled={!plans.some((plan) => plan.plan_variant === 'ai')}
          >
            <strong>Claude AI plan</strong>
            <span>
              {plans.some(
                (plan) =>
                  plan.plan_variant === 'ai' && plan.generation_status === 'ready',
              )
                ? 'AI-ranked recipes and draft ideas'
                : plans.some((plan) => plan.plan_variant === 'ai')
                  ? 'Generation failed — open to retry'
                  : 'AI variant unavailable'}
            </span>
          </button>
        </section>
      )}

      <section className="plan-history">
        <span>Versions</span>
        <div>
          {plans.filter((plan) => plan.plan_variant === activeVariant).map((plan) => (
            <button type="button" className={planId(plan) === (selected && planId(selected)) ? 'active' : ''} onClick={() => setSelected(plan)} key={planId(plan)}>
              v{plan.version} - {plan.status}
            </button>
          ))}
          {plans.length === 0 && <p>No plans available.</p>}
        </div>
      </section>

      {selected && (
        <section className="plan-editor">
          {selected.generation_status === 'failed' && (
            <div className="plan-generation-failed">
              <strong>Claude could not create this variant.</strong>
              <p>
                The Vault Recipe Plan is still usable. Retry this AI variant when
                the Claude connection is available.
              </p>
            </div>
          )}
          <div className="plan-day-tabs">
            {DAYS.map((day) => <button type="button" className={day === activeDay ? 'active' : ''} onClick={() => setActiveDay(day)} key={day}>{day.slice(0, 3)}</button>)}
          </div>

          <div className="plan-editor-heading">
            <div><span>{activeDay}</span><h2>{currentDay?.totals.calories ?? 0} kcal - {currentDay?.totals.netCarbs ?? 0}g net carbs</h2></div>
            <div className={selected.validation.keto_compliant ? 'validation-ok' : 'validation-warning'}>
              {selected.validation.keto_compliant ? 'Validated' : `${selected.validation.errors.length} validation issue(s)`}
            </div>
          </div>

          {(selected.validation.errors.length > 0 ||
            selected.validation.warnings.length > 0 ||
            (Array.isArray(selected.generation_metadata.coverage_warnings) &&
              selected.generation_metadata.coverage_warnings.length > 0)) && (
            <details className="plan-validation-ledger" open={selected.validation.errors.length > 0}>
              <summary>Validation and coverage notes</summary>
              {selected.validation.errors.map((message) => <p className="error" key={`error-${message}`}>{message}</p>)}
              {selected.validation.warnings.map((message) => <p className="warning" key={`warning-${message}`}>{message}</p>)}
              {(Array.isArray(selected.generation_metadata.coverage_warnings)
                ? selected.generation_metadata.coverage_warnings
                : []).map((message) => <p className="coverage" key={`coverage-${String(message)}`}>{String(message)}</p>)}
            </details>
          )}

          <div className="meal-editor-list">
            {currentDay && MEALS.map((mealType) => {
              const meal = currentDay.meals[mealType];
              return (
                <article key={mealType}>
                  <header>
                    <span>{mealType}</span>
                    <div className="meal-origin-actions">
                      <small className={`meal-origin meal-origin-${meal.recipeOrigin ?? 'vault'}`}>
                        {meal.recipeOrigin === 'ai_generated' ? 'AI draft' : 'Vault'}
                      </small>
                      {!isPatient && <><button type="button" title={selected.plan_variant === 'ai' ? 'Request another AI suggestion' : 'Suggest another approved recipe'} onClick={() => void regenerateMeal(mealType)}><RefreshCw size={15} /></button>{meal.publicationStatus === 'published' && <button type="button" title="Save as organization recipe" onClick={() => void saveMealAsRecipe(mealType)}><BookPlus size={16} /></button>}</>}
                    </div>
                  </header>
                  {isPatient ? (
                    <div className="patient-meal"><h3>{meal.title}</h3><p>{meal.calories} kcal - P {meal.protein}g - F {meal.fat}g - NC {meal.netCarbs}g</p>{meal.ingredients?.length ? <ul>{meal.ingredients.map((ingredient, index) => <li key={index}>{ingredient.quantity} {ingredient.item}</li>)}</ul> : null}</div>
                  ) : (
                    <div className="meal-fields">
                      <label className="meal-wide">
                        Replace from eligible recipes
                        <select value="" onChange={(event) => replaceMeal(mealType, event.target.value)}>
                          <option value="">Choose a replacement</option>
                          {replacementRecipes
                            .filter(
                              (recipe) => recipe.mealType === mealType,
                            )
                            .map((recipe) => (
                              <option value={recipe.id} key={recipe.id}>
                                {recipe.title} - {recipe.netCarbs}g net carbs
                                {recipe.origin === 'ai_generated' ? ' - AI draft' : ''}
                              </option>
                            ))}
                        </select>
                      </label>
                      <div className="meal-trusted-summary meal-wide">
                        <strong>{meal.title}</strong><span>{meal.calories} kcal</span><span>P {meal.protein}g</span><span>F {meal.fat}g</span><span>NC {meal.netCarbs}g</span>
                      </div>
                      <label className="meal-wide">
                        Portion multiplier
                        <select value={meal.portionMultiplier ?? 1} onChange={(event) => updatePortion(activeDay, mealType, Number(event.target.value))}>
                          {[0.5, 0.75, 1, 1.25, 1.5, 1.75, 2].map((value) => <option value={value} key={value}>{value}× serving</option>)}
                        </select>
                      </label>
                      <div className="meal-reference meal-wide">
                        {meal.ingredients?.length ? <details><summary>Ingredients</summary><ul>{meal.ingredients.map((ingredient, index) => <li key={index}>{ingredient.quantity} {ingredient.item}</li>)}</ul></details> : null}
                        {meal.instructions?.length ? <details><summary>Instructions</summary><ol>{meal.instructions.map((instruction, index) => <li key={index}>{instruction}</li>)}</ol></details> : null}
                      </div>
                      {meal.publicationStatus && meal.publicationStatus !== 'published' && <p className="meal-draft-warning meal-wide">This AI recipe must be reviewed and published before release. <Link to={`${organizationRoot}/knowledge`}>Open review queue</Link></p>}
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
            {!isPatient && selected.status === 'draft' && <><button type="button" onClick={() => void regenerate()}><RefreshCw size={16} />{selected.generation_status === 'failed' ? 'Retry AI generation' : 'Regenerate'}</button>{selected.generation_status === 'ready' && <><button type="button" onClick={() => void saveDraft()}><Save size={16} />Save version</button><button type="button" className="release-action" onClick={() => void release()}><Send size={16} />Release to patient</button></>}</>}
            {selected.status === 'released' && selected.selected_for_release && <button type="button" onClick={() => void downloadPdf()}><Download size={16} />Download PDF</button>}
          </footer>
        </section>
      )}
    </main>
  );
}
