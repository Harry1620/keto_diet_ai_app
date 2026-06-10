import { useState, type FormEvent } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context';
import { supabase } from '../../lib/supabase';
import './auth.css';

type AuthMode = 'login' | 'signup' | 'reset';

interface LocationState {
  from?: string;
}

function getTitle(mode: AuthMode) {
  if (mode === 'signup') return 'Build better care, together.';
  if (mode === 'reset') return 'Reset your access.';
  return 'Welcome back.';
}

export default function AuthPage() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mode, setMode] = useState<AuthMode>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const destination =
    (location.state as LocationState | null)?.from || '/';

  if (loading) {
    return (
      <div className="auth-callback">
        <div className="auth-callback-pulse" />
        <p>Restoring your session...</p>
      </div>
    );
  }

  if (user) {
    return <Navigate to={destination} replace />;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError('');
    setMessage('');

    try {
      if (mode === 'reset') {
        const { error: resetError } = await supabase.auth.resetPasswordForEmail(
          email,
          { redirectTo: `${window.location.origin}/auth/callback` },
        );
        if (resetError) throw resetError;
        setMessage('Check your inbox for the password reset link.');
        return;
      }

      if (mode === 'signup') {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { full_name: fullName.trim() },
            emailRedirectTo: `${window.location.origin}/auth/callback`,
          },
        });
        if (signUpError) throw signUpError;

        if (!data.session) {
          setMessage('Check your inbox to confirm your account.');
          return;
        }
      } else {
        const { error: signInError } =
          await supabase.auth.signInWithPassword({ email, password });
        if (signInError) throw signInError;
      }

      navigate(destination, { replace: true });
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : 'Authentication failed. Please try again.',
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleGoogleSignIn() {
    setSubmitting(true);
    setError('');

    const { error: oauthError } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    });

    if (oauthError) {
      setError(oauthError.message);
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-page">
      <section className="auth-story" aria-label="Platform introduction">
        <div className="auth-brand">
          <span className="auth-brand-mark">N</span>
          <span>Nourish Practice</span>
        </div>

        <div className="auth-story-copy">
          <p className="auth-eyebrow">CARE OPERATIONS, SIMPLIFIED</p>
          <h1>One calm space for every client journey.</h1>
          <p>
            Invite clients, organize their nutrition plans, and track daily
            progress without losing the human context behind the numbers.
          </p>
        </div>

        <div className="auth-proof">
          <span>14-day trial</span>
          <span>Private workspaces</span>
          <span>Built for care teams</span>
        </div>
      </section>

      <main className="auth-panel">
        <div className="auth-card">
          <p className="auth-step">
            {mode === 'signup' ? 'Create your practice' : 'Practice portal'}
          </p>
          <h2>{getTitle(mode)}</h2>
          <p className="auth-card-intro">
            {mode === 'reset'
              ? 'Enter your account email and we will send a secure reset link.'
              : 'Use your work email to continue to your care workspace.'}
          </p>

          {mode !== 'reset' && (
            <>
              <button
                className="auth-google"
                type="button"
                onClick={() => void handleGoogleSignIn()}
                disabled={submitting}
              >
                <span className="google-g">G</span>
                Continue with Google
              </button>
              <div className="auth-divider">
                <span>or continue with email</span>
              </div>
            </>
          )}

          <form onSubmit={(event) => void handleSubmit(event)}>
            {mode === 'signup' && (
              <label className="auth-field">
                <span>Full name</span>
                <input
                  autoComplete="name"
                  value={fullName}
                  onChange={(event) => setFullName(event.target.value)}
                  placeholder="Dr. Asha Mehta"
                  required
                />
              </label>
            )}

            <label className="auth-field">
              <span>Work email</span>
              <input
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@practice.com"
                required
              />
            </label>

            {mode !== 'reset' && (
              <label className="auth-field">
                <span>Password</span>
                <input
                  type="password"
                  autoComplete={
                    mode === 'signup' ? 'new-password' : 'current-password'
                  }
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  minLength={8}
                  placeholder="At least 8 characters"
                  required
                />
              </label>
            )}

            {error && <p className="auth-alert auth-alert-error">{error}</p>}
            {message && (
              <p className="auth-alert auth-alert-success">{message}</p>
            )}

            <button
              className="auth-submit"
              type="submit"
              disabled={submitting}
            >
              {submitting
                ? 'Please wait...'
                : mode === 'signup'
                  ? 'Create account'
                  : mode === 'reset'
                    ? 'Send reset link'
                    : 'Sign in'}
            </button>
          </form>

          <div className="auth-actions">
            {mode === 'login' ? (
              <button type="button" onClick={() => setMode('reset')}>
                Forgot password?
              </button>
            ) : mode === 'reset' ? (
              <button type="button" onClick={() => setMode('login')}>
                Back to sign in
              </button>
            ) : (
              <span aria-hidden="true" />
            )}
            {mode !== 'reset' && (
              <button
                type="button"
                onClick={() =>
                  setMode((current) =>
                    current === 'signup' ? 'login' : 'signup',
                  )
                }
              >
                {mode === 'signup'
                  ? 'Already have an account? Sign in'
                  : 'New practice? Start free'}
              </button>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
