import { useEffect, useState, type FormEvent } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAccount, useAuth } from '../../context';
import { apiRequest } from '../../lib/apiClient';
import { clearAuthIntent, getAuthIntent } from '../../lib/authIntent';
import {
  getPendingKnowledgeSetup,
  getPendingKnowledgeSetupRoute,
} from '../../lib/pendingKnowledgeSetup';
import './onboarding.css';

type PlanTier = 'starter' | 'professional' | 'enterprise';
type PractitionerType = 'coach' | 'doctor' | 'nutritionist' | 'other';

const PLANS: Array<{
  id: PlanTier;
  name: string;
  price: string;
  clients: string;
}> = [
  { id: 'starter', name: 'Starter', price: 'INR 2,999', clients: 'Up to 25 clients' },
  {
    id: 'professional',
    name: 'Professional',
    price: 'INR 7,999',
    clients: 'Up to 150 clients',
  },
  {
    id: 'enterprise',
    name: 'Enterprise',
    price: 'INR 19,999',
    clients: 'Unlimited clients',
  },
];

interface OnboardingPageProps {
  allowAdditionalOrganization?: boolean;
}

interface OrganizationCreateResponse {
  organization_id: string;
  workspace_id: string;
  created: boolean;
}

export default function OnboardingPage({
  allowAdditionalOrganization = false,
}: OnboardingPageProps) {
  const {
    account,
    loading,
    refreshAccount,
    selectOrganization,
    selectWorkspace,
  } = useAccount();
  const { signOut } = useAuth();
  const navigate = useNavigate();
  const [buyerName, setBuyerName] = useState(
    account?.profile.full_name || '',
  );
  const [organizationName, setOrganizationName] = useState('');
  const [practitionerType, setPractitionerType] =
    useState<PractitionerType>('nutritionist');
  const [plan, setPlan] = useState<PlanTier>('professional');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!buyerName && account?.profile.full_name) {
      setBuyerName(account.profile.full_name);
    }
  }, [account?.profile.full_name, buyerName]);

  if (
    !allowAdditionalOrganization &&
    !loading &&
    account?.organizations.length
  ) {
    return <Navigate to="/" replace />;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError('');

    try {
      const created = await apiRequest<OrganizationCreateResponse>(
        '/api/organizations',
        {
          method: 'POST',
          body: JSON.stringify({
            buyerName,
            organizationName,
            practitionerType,
            plan,
          }),
        },
      );
      await refreshAccount();
      selectOrganization(created.organization_id);
      selectWorkspace(created.workspace_id);
      const pendingSetup = getPendingKnowledgeSetup();
      const intent = getAuthIntent();
      const destination = pendingSetup
        ? getPendingKnowledgeSetupRoute(pendingSetup)
        : intent?.returnTo ||
          (allowAdditionalOrganization
            ? '/organization/settings'
            : '/knowledge?setup=recipes');
      clearAuthIntent();
      navigate(
        destination,
        { replace: true },
      );
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : 'Unable to create your workspace',
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="onboarding-page">
      <div className="onboarding-shell">
        {allowAdditionalOrganization && (
          <button
            className="onboarding-back"
            type="button"
            onClick={() => navigate('/')}
          >
            Back home
          </button>
        )}
        {!allowAdditionalOrganization && (
          <button
            className="onboarding-sign-out"
            type="button"
            onClick={() => void signOut()}
          >
            Sign out
          </button>
        )}
        <header className="onboarding-header">
          <span className="onboarding-kicker">STEP 1 OF 2</span>
          <h1>
            {allowAdditionalOrganization
              ? 'Create another organization.'
              : 'Set up your practice.'}
          </h1>
          <p>
            We will create your organization and its private default office.
            Payments are disabled during testing.
          </p>
        </header>

        <form
          className="onboarding-form"
          onSubmit={(event) => void handleSubmit(event)}
        >
          <section className="onboarding-section">
            <div>
              <span className="section-number">01</span>
              <h2>Practice details</h2>
            </div>

            <div className="onboarding-fields">
              <label>
                <span>Your name</span>
                <input
                  value={buyerName}
                  onChange={(event) => setBuyerName(event.target.value)}
                  placeholder="Dr. Asha Mehta"
                  minLength={2}
                  maxLength={100}
                  required
                />
              </label>

              <label>
                <span>Organization name</span>
                <input
                  value={organizationName}
                  onChange={(event) => setOrganizationName(event.target.value)}
                  placeholder="Asha Nutrition Clinic"
                  minLength={2}
                  maxLength={120}
                  required
                />
              </label>

              <label>
                <span>Your role</span>
                <select
                  value={practitionerType}
                  onChange={(event) =>
                    setPractitionerType(event.target.value as PractitionerType)
                  }
                >
                  <option value="nutritionist">Nutritionist</option>
                  <option value="doctor">Doctor</option>
                  <option value="coach">Coach</option>
                  <option value="other">Other practitioner</option>
                </select>
              </label>
            </div>
          </section>

          <section className="onboarding-section plan-section">
            <div>
              <span className="section-number">02</span>
              <h2>Choose your starting tier</h2>
              <p>No charge today. Your 14-day trial begins after authorization.</p>
            </div>

            <div className="plan-options">
              {PLANS.map((candidate) => (
                <label
                  className={`plan-option ${plan === candidate.id ? 'selected' : ''}`}
                  key={candidate.id}
                >
                  <input
                    type="radio"
                    name="plan"
                    value={candidate.id}
                    checked={plan === candidate.id}
                    onChange={() => setPlan(candidate.id)}
                  />
                  <span className="plan-name">{candidate.name}</span>
                  <strong>{candidate.price}<small>/mo</small></strong>
                  <span className="plan-clients">{candidate.clients}</span>
                </label>
              ))}
            </div>
          </section>

          {error && <p className="onboarding-error">{error}</p>}

          <footer className="onboarding-footer">
            <p>You can change plans before billing is activated.</p>
            <button type="submit" disabled={submitting}>
              {submitting
                ? 'Creating organization...'
                : allowAdditionalOrganization
                  ? 'Create organization'
                  : 'Create my organization'}
            </button>
          </footer>
        </form>
      </div>
    </main>
  );
}
