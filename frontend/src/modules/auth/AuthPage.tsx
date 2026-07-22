import { useEffect, useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  HeartHandshake,
  LockKeyhole,
  UsersRound,
} from 'lucide-react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context';
import {
  getAuthIntent,
  getIntentFromSearch,
  setAuthIntent,
} from '../../lib/authIntent';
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
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const destination =
    (location.state as LocationState | null)?.from || '/';
  const searchIntent = getIntentFromSearch(location.search);
  const currentIntent = searchIntent ?? getAuthIntent();
  const isPractice =
    currentIntent?.type !== 'individual' &&
    currentIntent?.type !== 'invitation';

  useEffect(() => {
    if (searchIntent) {
      setAuthIntent({
        ...searchIntent,
        returnTo: destination !== '/' ? destination : undefined,
      });
    }
  }, [destination, searchIntent]);

  if (loading) {
    return (
      <div className="auth-callback">
        <div className="auth-callback-pulse" />
        <p>Restoring your session...</p>
      </div>
    );
  }

  if (user) {
    return <Navigate to="/auth/callback" replace />;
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
        if (isPractice) {
          setAuthIntent({
            type: 'organization',
            returnTo: '/knowledge?setup=recipes',
          });
        }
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

      navigate('/auth/callback', { replace: true });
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

    if (mode === 'signup' && isPractice) {
      setAuthIntent({
        type: 'organization',
        returnTo: '/knowledge?setup=recipes',
      });
    }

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
          <span>
            {currentIntent?.type === 'individual'
              ? 'Nourish Personal'
              : 'Nourish Practice'}
          </span>
        </div>

        <div className="auth-story-copy">
          <p className="auth-eyebrow">
            {currentIntent?.type === 'individual'
              ? 'PERSONAL WELLNESS, SIMPLIFIED'
              : currentIntent?.type === 'invitation'
                ? 'YOUR PRIVATE INVITATION'
                : 'CARE OPERATIONS, SIMPLIFIED'}
          </p>
          <h1>
            {currentIntent?.type === 'individual'
              ? 'One calm space for your wellness journey.'
              : currentIntent?.type === 'invitation'
                ? 'Connect with your care team.'
                : 'One calm space for every client journey.'}
          </h1>
          <p>
            {currentIntent?.type === 'individual'
              ? 'Plan meals, support your mental wellbeing, and build healthier routines with one account.'
              : currentIntent?.type === 'invitation'
                ? 'Sign in with the invited email address to securely join the correct organization.'
                : 'Invite clients, organize their nutrition plans, and track daily progress without losing the human context behind the numbers.'}
          </p>

          {isPractice && <div className="auth-story-points" aria-label="Practice benefits">
            <article>
              <HeartHandshake aria-hidden="true" />
              <span><strong>Human-led planning</strong><small>AI assists. Your care team decides.</small></span>
            </article>
            <article>
              <UsersRound aria-hidden="true" />
              <span><strong>One client workspace</strong><small>Reports, recipes, plans, and progress together.</small></span>
            </article>
            <article>
              <CheckCircle2 aria-hidden="true" />
              <span><strong>Review before release</strong><small>Every plan stays editable and accountable.</small></span>
            </article>
          </div>}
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
            {currentIntent?.type === 'individual'
              ? 'Personal account'
              : currentIntent?.type === 'invitation'
                ? 'Client access'
                : mode === 'signup'
                  ? 'Create your practice'
                  : 'Practice portal'}
          </p>
          <h2>{getTitle(mode)}</h2>
          <p className="auth-card-intro">
            {mode === 'reset'
              ? 'Enter your account email and we will send a secure reset link.'
              : currentIntent?.type === 'individual'
                ? 'Use your email to continue to your personal wellness space.'
                : currentIntent?.type === 'invitation'
                  ? 'Use the email address that received the invitation.'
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
              <span>
                {currentIntent?.type === 'organization'
                  ? 'Work email'
                  : 'Email address'}
              </span>
              <input
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder={
                  currentIntent?.type === 'organization'
                    ? 'you@practice.com'
                    : 'you@example.com'
                }
                required
              />
            </label>

            {mode !== 'reset' && (
              <label className="auth-field">
                <span>Password</span>
                <div className="auth-password-field">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={
                      mode === 'signup' ? 'new-password' : 'current-password'
                    }
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    minLength={8}
                    placeholder="At least 8 characters"
                    required
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    onClick={() => setShowPassword((visible) => !visible)}
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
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
                  : currentIntent?.type === 'organization'
                    ? 'New practice? Start free'
                    : 'New here? Create an account'}
              </button>
            )}
          </div>

          <p className="auth-security-note">
            <LockKeyhole size={14} aria-hidden="true" />
            Recipe and client data are added only after secure sign-in.
          </p>
        </div>
      </main>
    </div>
  );
}
