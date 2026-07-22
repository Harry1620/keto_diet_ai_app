import { useState, type FormEvent } from 'react';
import { ApiRequestError, apiFormRequest, apiRequest } from '../../lib/apiClient';
import type { AnalyzePlanResponse, StoredPlan } from '../plans/types';
import './planner.css';

export default function PersonalPlannerPage() {
  const [file, setFile] = useState<File | null>(null);
  const [age, setAge] = useState('35');
  const [gender, setGender] = useState('female');
  const [height, setHeight] = useState('170');
  const [weight, setWeight] = useState('75');
  const [goal, setGoal] = useState('weight_loss');
  const [diet, setDiet] = useState('keto_vegetarian');
  const [confirmed, setConfirmed] = useState(false);
  const [plan, setPlan] = useState<StoredPlan | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function generate(event: FormEvent) {
    event.preventDefault();
    if (!file) { setError('Choose a blood report PDF.'); return; }
    setBusy(true); setError('');
    const data = new FormData();
    data.set('file', file);
    data.set('profile', JSON.stringify({ age: Number(age), gender, heightCm: Number(height), weightKg: Number(weight) }));
    data.set('goal', goal); data.set('diet_type', diet); data.set('non_veg_days', '[]'); data.set('markers_confirmed', String(confirmed));
    try {
      const result = await apiFormRequest<AnalyzePlanResponse>('/api/planner/analyze-keto', data);
      const id = result.vaultPlan.planId || result.generated_plan_id;
      setPlan(await apiRequest<StoredPlan>(`/api/planner/plans/${id}`));
    } catch (caught) {
      if (caught instanceof ApiRequestError && caught.body?.requires_confirmation === true) {
        setConfirmed(true); setError('We found ambiguous markers. Review your report, then submit again to confirm.');
      } else setError(caught instanceof Error ? caught.message : 'Unable to generate a plan');
    } finally { setBusy(false); }
  }

  return <main className="personal-planner"><span className="planner-hub-kicker">Personal · Meal planning</span><h1>Your private<br/>meal planner.</h1><p>Generate a plan for yourself. Organization patient records are not available in this space.</p>
    <form onSubmit={generate} className="personal-planner-form">
      <label>Blood report PDF<input type="file" accept="application/pdf" onChange={(event) => setFile(event.target.files?.[0] ?? null)} required /></label>
      <label>Age<input value={age} onChange={(e) => setAge(e.target.value)} type="number" min="18" required /></label>
      <label>Gender<select value={gender} onChange={(e) => setGender(e.target.value)}><option value="female">Female</option><option value="male">Male</option><option value="other">Other</option></select></label>
      <label>Height (cm)<input value={height} onChange={(e) => setHeight(e.target.value)} type="number" required /></label>
      <label>Weight (kg)<input value={weight} onChange={(e) => setWeight(e.target.value)} type="number" required /></label>
      <label>Goal<select value={goal} onChange={(e) => setGoal(e.target.value)}><option value="weight_loss">Weight loss</option><option value="maintenance">Maintenance</option><option value="muscle_gain">Muscle gain</option></select></label>
      <label>Diet<select value={diet} onChange={(e) => setDiet(e.target.value)}><option value="keto_vegetarian">Keto vegetarian</option><option value="keto_non_vegetarian">Keto non-vegetarian</option></select></label>
      <button disabled={busy}>{busy ? 'Building your week…' : confirmed ? 'Confirm markers and generate' : 'Generate private plan'}</button>
    </form>{error && <p className="planner-hub-alert">{error}</p>}
    {plan && <section className="personal-plan-result"><h2>Your seven-day plan</h2><div>{plan.plan.map((day) => <article key={day.day}><h3>{day.day}</h3>{Object.entries(day.meals).map(([type, meal]) => <p key={type}><small>{type}</small><strong>{meal.title}</strong></p>)}</article>)}</div></section>}
  </main>;
}
