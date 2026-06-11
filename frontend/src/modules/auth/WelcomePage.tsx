import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context';
import { setAuthIntent, type AuthIntentType } from '../../lib/authIntent';
import './welcome.css';

interface LocationState {
  from?: string;
}

export default function WelcomePage() {
  const { user, loading } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const returnTo = (location.state as LocationState | null)?.from;

  if (loading) {
    return (
      <div className="auth-callback">
        <div className="auth-callback-pulse" />
        <p>Preparing Nourish...</p>
      </div>
    );
  }

  if (user) return <Navigate to={returnTo || '/'} replace />;

  function continueWith(intent: AuthIntentType) {
    setAuthIntent({
      type: intent,
      returnTo: returnTo && returnTo !== '/' ? returnTo : undefined,
    });
    navigate(`/auth?intent=${intent}`, {
      state: returnTo ? { from: returnTo } : undefined,
    });
  }

  return (
    <main className="welcome-page">
      <section className="welcome-intro">
        <div className="welcome-brand">
          <span className="welcome-brand-mark">N</span>
          <span>Nourish</span>
        </div>
        <div>
          <p className="welcome-eyebrow">ONE ACCOUNT, YOUR WAY</p>
          <h1>How will you use Nourish today?</h1>
          <p className="welcome-lead">
            Your choice sets up the right starting point. You can join or create
            organizations later with the same account.
          </p>
        </div>
      </section>

      <section className="welcome-options" aria-label="Choose account journey">
        <button
          className="welcome-option welcome-option-personal"
          type="button"
          onClick={() => continueWith('individual')}
        >
          <span className="welcome-option-number">01</span>
          <span className="welcome-option-copy">
            <strong>Continue as an Individual</strong>
            <small>
              Use meal planning, mental wellness, and sports tools for yourself.
            </small>
          </span>
          <span className="welcome-option-arrow" aria-hidden="true">
            &rarr;
          </span>
        </button>

        <button
          className="welcome-option welcome-option-organization"
          type="button"
          onClick={() => continueWith('organization')}
        >
          <span className="welcome-option-number">02</span>
          <span className="welcome-option-copy">
            <strong>Create or Manage an Organization</strong>
            <small>
              Run a practice, invite clients, and coordinate your care team.
            </small>
          </span>
          <span className="welcome-option-arrow" aria-hidden="true">
            &rarr;
          </span>
        </button>

        <p className="welcome-invitation-note">
          Have a client invitation? Open the private link from your email so we
          can connect you to the correct organization.
        </p>
      </section>
    </main>
  );
}
