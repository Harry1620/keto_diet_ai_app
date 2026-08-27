import { AlertCircle, Check, FileText, Upload, X } from 'lucide-react';
import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { ApiRequestError, apiFormRequest } from '../../lib/apiClient';
import type {
  AnalyzePlanResponse,
  DietType,
  GeneratedPlan,
  Goal,
  MarkerConfirmationResponse,
  Weekday,
} from './types';
import './planner.css';

const WEEKDAYS: Weekday[] = [
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
  'sunday',
];

const MAX_PDF_SIZE = 10 * 1024 * 1024;

async function validatePdf(file: File): Promise<string> {
  if (!file.name.toLowerCase().endsWith('.pdf')) {
    return 'Choose a file with a .pdf extension.';
  }
  if (file.type && file.type !== 'application/pdf') {
    return 'Only PDF blood reports are accepted.';
  }
  if (file.size > MAX_PDF_SIZE) {
    return 'PDF must be 10 MB or smaller.';
  }

  const signature = new TextDecoder().decode(
    await file.slice(0, 5).arrayBuffer(),
  );
  return signature === '%PDF-' ? '' : 'This file is not a valid PDF.';
}

function formatFileSize(bytes: number): string {
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

function labelMarker(marker: string): string {
  return marker.replaceAll('_', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function PlanPreview({ plan }: { plan: GeneratedPlan }) {
  return (
    <section className="personal-plan-result" aria-labelledby="plan-result-title">
      <div className="personal-plan-result-heading">
        <div>
          <h2 id="plan-result-title">Your seven-day plan</h2>
          <p>{plan.validation.keto_compliant ? 'All keto checks passed.' : 'Review validation notes before using this plan.'}</p>
        </div>
        <dl>
          <div><dt>Daily target</dt><dd>{plan.targets.calories} kcal</dd></div>
          <div><dt>Net carbs</dt><dd>{plan.targets.netCarbsRange.join('-')} g</dd></div>
          <div><dt>Protein</dt><dd>{plan.targets.proteinGrams} g</dd></div>
        </dl>
      </div>

      {(plan.validation.errors.length > 0 || plan.validation.warnings.length > 0) && (
        <div className="planner-validation-notes">
          {[...plan.validation.errors, ...plan.validation.warnings].map((message) => (
            <p key={message}><AlertCircle size={16} aria-hidden="true" />{message}</p>
          ))}
        </div>
      )}

      <div className="personal-plan-days">
        {plan.plan.map((day) => (
          <article key={day.day}>
            <div className="personal-plan-day-heading">
              <h3>{day.day}</h3>
              <span>{day.totals.calories} kcal</span>
            </div>
            {Object.entries(day.meals).map(([type, meal]) => (
              <p key={type}>
                <small>{type}</small>
                <strong>{meal.title}</strong>
                <span>{meal.netCarbs} g net carbs</span>
              </p>
            ))}
          </article>
        ))}
      </div>
    </section>
  );
}

export default function PersonalPlannerPage() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState('');
  const [age, setAge] = useState('35');
  const [gender, setGender] = useState('female');
  const [height, setHeight] = useState('165');
  const [weight, setWeight] = useState('70');
  const [goal, setGoal] = useState<Goal>('weight_loss');
  const [diet, setDiet] = useState<DietType>('keto_vegetarian');
  const [nonVegDays, setNonVegDays] = useState<Weekday[]>([]);
  const [confirmation, setConfirmation] = useState<MarkerConfirmationResponse | null>(null);
  const [plan, setPlan] = useState<GeneratedPlan | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  function toggleNonVegDay(day: Weekday) {
    setNonVegDays((current) =>
      current.includes(day)
        ? current.filter((item) => item !== day)
        : [...current, day],
    );
  }

  async function chooseFile(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const selectedFile = input.files?.[0] ?? null;
    setConfirmation(null);
    setPlan(null);

    if (!selectedFile) {
      setFile(null);
      setFileError('');
      return;
    }

    const validationError = await validatePdf(selectedFile);
    if (validationError) {
      input.value = '';
      setFile(null);
      setFileError(validationError);
      return;
    }

    setFile(selectedFile);
    setFileError('');
    setError('');
  }

  function clearFile() {
    if (fileInputRef.current) fileInputRef.current.value = '';
    setFile(null);
    setFileError('');
    setConfirmation(null);
    setPlan(null);
  }

  async function generate(event: FormEvent) {
    event.preventDefault();
    if (!file) {
      setFileError('Choose a blood report PDF.');
      return;
    }

    const validationError = await validatePdf(file);
    if (validationError) {
      setFileError(validationError);
      return;
    }

    setBusy(true);
    setError('');
    setFileError('');
    setPlan(null);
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
    data.set('non_veg_days', JSON.stringify(diet === 'keto_non_vegetarian' ? nonVegDays : []));
    data.set('markers_confirmed', String(Boolean(confirmation)));

    try {
      const result = await apiFormRequest<AnalyzePlanResponse>(
        '/api/planner/analyze-keto',
        data,
      );
      setConfirmation(null);
      setPlan(result.plan);
    } catch (caught) {
      if (
        caught instanceof ApiRequestError &&
        caught.status === 409 &&
        caught.body?.requires_confirmation === true
      ) {
        setConfirmation(caught.body as unknown as MarkerConfirmationResponse);
      } else {
        setError(caught instanceof Error ? caught.message : 'Unable to generate a plan.');
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="personal-planner">
      <header className="personal-planner-header">
        <h1>Build your seven-day keto plan.</h1>
        <p>
          Upload a blood report, add your profile, and get a plan in one request.
          Reports and plans are not stored.
        </p>
      </header>

      <section className="personal-planner-real" aria-labelledby="planner-form-title">
        <div className="personal-planner-real-heading">
          <Upload size={20} aria-hidden="true" />
          <h2 id="planner-form-title">Plan details</h2>
        </div>
        <form onSubmit={generate} className="personal-planner-form">
          <div className="personal-planner-file-field">
            <label className="personal-planner-file" htmlFor="blood-report">
              Blood report PDF
              <span className={file ? 'has-file' : undefined}>
                <FileText size={17} aria-hidden="true" />
                <span>{file?.name ?? 'Choose a PDF'}</span>
                {file && <small>{formatFileSize(file.size)}</small>}
              </span>
            </label>
            <input
              ref={fileInputRef}
              id="blood-report"
              className="personal-planner-file-input"
              type="file"
              accept=".pdf,application/pdf"
              aria-describedby="blood-report-help blood-report-error"
              aria-invalid={Boolean(fileError)}
              onChange={chooseFile}
              required
            />
            {file && (
              <button className="personal-planner-file-clear" type="button" onClick={clearFile} aria-label="Remove selected PDF">
                <X size={16} aria-hidden="true" />
              </button>
            )}
            <small id="blood-report-help" className="personal-planner-file-help">PDF only, up to 10 MB.</small>
            <span id="blood-report-error" className="personal-planner-file-error" role="alert">{fileError}</span>
          </div>
          <label>Age<input value={age} onChange={(event) => setAge(event.target.value)} type="number" min="18" max="120" required /></label>
          <label>Gender<select value={gender} onChange={(event) => setGender(event.target.value)}><option value="female">Female</option><option value="male">Male</option><option value="other">Other</option></select></label>
          <label>Height (cm)<input value={height} onChange={(event) => setHeight(event.target.value)} type="number" min="100" max="250" required /></label>
          <label>Weight (kg)<input value={weight} onChange={(event) => setWeight(event.target.value)} type="number" min="30" max="350" required /></label>
          <label>Goal<select value={goal} onChange={(event) => setGoal(event.target.value as Goal)}><option value="weight_loss">Weight loss</option><option value="maintenance">Maintenance</option><option value="weight_gain">Weight gain</option></select></label>
          <label>Diet<select value={diet} onChange={(event) => setDiet(event.target.value as DietType)}><option value="keto_vegetarian">Keto vegetarian</option><option value="keto_non_vegetarian">Keto non-vegetarian</option><option value="keto_vegan">Keto vegan</option></select></label>

          {diet === 'keto_non_vegetarian' && (
            <fieldset className="personal-planner-days">
              <legend>Non-vegetarian days</legend>
              <div>
                {WEEKDAYS.map((day) => (
                  <label key={day}>
                    <input
                      type="checkbox"
                      checked={nonVegDays.includes(day)}
                      onChange={() => toggleNonVegDay(day)}
                    />
                    {day.slice(0, 3)}
                  </label>
                ))}
              </div>
            </fieldset>
          )}

          {confirmation && (
            <div className="planner-marker-confirmation" role="status">
              <AlertCircle size={20} aria-hidden="true" />
              <div>
                <h3>Confirm extracted markers</h3>
                <p>Report has limited or conflicting marker data. Check values, then generate again.</p>
                <dl>
                  {Object.entries(confirmation.markers)
                    .filter(([, value]) => value !== null)
                    .map(([marker, value]) => (
                      <div key={marker}><dt>{labelMarker(marker)}</dt><dd>{value}</dd></div>
                    ))}
                </dl>
              </div>
            </div>
          )}

          <button type="submit" disabled={busy}>
            {busy ? 'Building your week...' : confirmation ? <><Check size={17} aria-hidden="true" />Confirm markers and generate</> : 'Generate plan'}
          </button>
        </form>
      </section>

      <div className="planner-status" aria-live="polite">
        {error && <div className="planner-hub-alert" role="alert">{error}</div>}
      </div>
      {plan && <PlanPreview plan={plan} />}
    </main>
  );
}
