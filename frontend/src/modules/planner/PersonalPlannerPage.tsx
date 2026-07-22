import { FlaskConical, ShieldCheck, Upload } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { ApiRequestError, apiFormRequest, apiRequest } from '../../lib/apiClient';
import type { AnalyzePlanResponse, StoredPlan } from '../plans/types';
import './planner.css';

interface DemoPlanResponse {
  demo: true;
  syntheticProfile: StoredPlan['profile'];
  syntheticMarkers: Record<string, number | null>;
  plan: StoredPlan;
}

function PlanPreview({ plan, demo }: { plan: StoredPlan; demo: boolean }) {
  return (
    <section className="personal-plan-result">
      <div className="personal-plan-result-heading">
        <div>
          <span>{demo ? 'Synthetic preview' : 'Private result'}</span>
          <h2>Your seven-day plan</h2>
        </div>
        <dl>
          <div><dt>Calories</dt><dd>{plan.targets.calories}</dd></div>
          <div><dt>Net carbs</dt><dd>{plan.targets.netCarbsRange.join('–')}g</dd></div>
          <div><dt>Validation</dt><dd>{plan.validation.keto_compliant ? 'Passed' : 'Review'}</dd></div>
        </dl>
      </div>
      {demo && (
        <p className="personal-demo-warning">
          Demo output uses synthetic health data and cannot be released or attached to a patient.
        </p>
      )}
      <div className="personal-plan-days">
        {plan.plan.map((day) => (
          <article key={day.day}>
            <h3>{day.day}</h3>
            {Object.entries(day.meals).map(([type, meal]) => (
              <p key={type}><small>{type}</small><strong>{meal.title}</strong></p>
            ))}
          </article>
        ))}
      </div>
    </section>
  );
}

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
  const [isDemo, setIsDemo] = useState(false);
  const [busy, setBusy] = useState<'demo' | 'report' | ''>('');
  const [error, setError] = useState('');

  async function runDemo() {
    setBusy('demo');
    setError('');
    try {
      const result = await apiRequest<DemoPlanResponse>('/api/planner/demo-keto', {
        method: 'POST',
        body: JSON.stringify({ goal, diet_type: diet }),
      });
      setPlan(result.plan);
      setIsDemo(true);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to generate the demo plan');
    } finally {
      setBusy('');
    }
  }

  async function generate(event: FormEvent) {
    event.preventDefault();
    if (!file) {
      setError('Choose a blood report PDF.');
      return;
    }
    setBusy('report');
    setError('');
    const data = new FormData();
    data.set('file', file);
    data.set('profile', JSON.stringify({
      age: Number(age),
      gender,
      heightCm: Number(height),
      weightKg: Number(weight),
    }));
    data.set('goal', goal);
    data.set('diet_type', diet);
    data.set('non_veg_days', '[]');
    data.set('markers_confirmed', String(confirmed));
    try {
      const result = await apiFormRequest<AnalyzePlanResponse>(
        '/api/planner/analyze-keto',
        data,
      );
      const id = result.vaultPlan.planId || result.generated_plan_id;
      setPlan(await apiRequest<StoredPlan>(`/api/planner/plans/${id}`));
      setIsDemo(false);
    } catch (caught) {
      if (
        caught instanceof ApiRequestError &&
        caught.body?.requires_confirmation === true
      ) {
        setConfirmed(true);
        setError('We found ambiguous markers. Review your report, then submit again to confirm.');
      } else {
        setError(caught instanceof Error ? caught.message : 'Unable to generate a plan');
      }
    } finally {
      setBusy('');
    }
  }

  return (
    <main className="personal-planner">
      <header className="personal-planner-header">
        <span className="planner-hub-kicker">Personal · Meal planning</span>
        <h1>Test the engine.<br />No client required.</h1>
        <p>
          Run a disposable sandbox plan with synthetic health markers, or use
          your own report in the private planner below.
        </p>
      </header>

      <section className="personal-demo-lab" aria-labelledby="demo-lab-title">
        <div className="personal-demo-icon"><FlaskConical size={25} /></div>
        <div className="personal-demo-copy">
          <span>Sandbox mode</span>
          <h2 id="demo-lab-title">One click. Seven days. Zero patient data.</h2>
          <p>
            Uses a fictional 38-year-old profile and synthetic markers to test
            recipe selection, macro targets, condition detection, and validation.
          </p>
          <div className="personal-demo-facts">
            <span><ShieldCheck size={15} /> Not persisted</span>
            <span>No invitation</span>
            <span>No blood report</span>
          </div>
        </div>
        <button type="button" disabled={Boolean(busy)} onClick={() => void runDemo()}>
          {busy === 'demo' ? 'Running sandbox…' : 'Run demo plan'}
        </button>
      </section>

      <section className="personal-planner-real">
        <div className="personal-planner-real-heading">
          <Upload size={20} />
          <div><span>Private mode</span><h2>Use your own report</h2></div>
        </div>
        <form onSubmit={generate} className="personal-planner-form">
          <label className="personal-planner-file">Blood report PDF<input type="file" accept="application/pdf" onChange={(event) => setFile(event.target.files?.[0] ?? null)} required /></label>
          <label>Age<input value={age} onChange={(event) => setAge(event.target.value)} type="number" min="18" required /></label>
          <label>Gender<select value={gender} onChange={(event) => setGender(event.target.value)}><option value="female">Female</option><option value="male">Male</option><option value="other">Other</option></select></label>
          <label>Height (cm)<input value={height} onChange={(event) => setHeight(event.target.value)} type="number" required /></label>
          <label>Weight (kg)<input value={weight} onChange={(event) => setWeight(event.target.value)} type="number" required /></label>
          <label>Goal<select value={goal} onChange={(event) => setGoal(event.target.value)}><option value="weight_loss">Weight loss</option><option value="maintenance">Maintenance</option><option value="weight_gain">Weight gain</option></select></label>
          <label>Diet<select value={diet} onChange={(event) => setDiet(event.target.value)}><option value="keto_vegetarian">Keto vegetarian</option><option value="keto_non_vegetarian">Keto non-vegetarian</option><option value="keto_vegan">Keto vegan</option></select></label>
          <button disabled={Boolean(busy)}>{busy === 'report' ? 'Building your week…' : confirmed ? 'Confirm markers and generate' : 'Generate private plan'}</button>
        </form>
      </section>

      {error && <div className="planner-hub-alert" role="alert">{error}</div>}
      {plan && <PlanPreview plan={plan} demo={isDemo} />}
    </main>
  );
}
