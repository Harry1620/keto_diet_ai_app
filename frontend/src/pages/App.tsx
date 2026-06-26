/**
 * ==============================================================================
 * APP ROOT COMPONENT
 * ==============================================================================
 *
 * This file handles ONLY:
 * - Route definitions
 * - Layout structure
 * - Feature-flag-aware routing
 *
 * NO BUSINESS LOGIC should be in this file.
 * All feature logic lives in /modules.
 *
 * ==============================================================================
 */

import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { Analytics } from '@vercel/analytics/react';
import { useAccount, useAuth } from '../context';
import { FEATURES, isFeatureEnabled } from '../config/features';
import BottomNav from '../components/BottomNav';
import PageSkeleton, { type SkeletonPage } from '../components/PageSkeleton';
import '../App.css';

const Dashboard = lazy(() => import('../components/Dashboard'));
const PlannerPage = lazy(() => import('../modules/planner/PlannerPage'));
const RecipesPage = lazy(() => import('../modules/recipes/RecipesPage'));
const AthletePage = lazy(() => import('../modules/athlete/AthletePage'));
const MentalPage = lazy(() => import('../modules/mental/MentalPage'));
const AuthPage = lazy(() => import('../modules/auth/AuthPage'));
const AuthCallback = lazy(() => import('../modules/auth/AuthCallback'));
const WelcomePage = lazy(() => import('../modules/auth/WelcomePage'));
const OnboardingPage = lazy(
  () => import('../modules/onboarding/OnboardingPage'),
);
const OrganizationSettingsPage = lazy(
  () => import('../modules/organization/OrganizationSettingsPage'),
);
const ClientListPage = lazy(
  () => import('../modules/clients/ClientListPage'),
);
const ClientProfilePage = lazy(
  () => import('../modules/clients/ClientProfilePage'),
);
const InvitationPage = lazy(
  () => import('../modules/clients/InvitationPage'),
);
const KnowledgeBasePage = lazy(
  () => import('../modules/knowledge/KnowledgeBasePage'),
);
const PlanStudioPage = lazy(
  () => import('../modules/plans/PlanStudioPage'),
);

function AuthenticatedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <PageSkeleton page="home" />;
  }

  if (!user) {
    return (
      <Navigate
        to="/welcome"
        replace
        state={{ from: `${location.pathname}${location.search}` }}
      />
    );
  }

  return <>{children}</>;
}

function TenantRoute({ children }: { children: React.ReactNode }) {
  const {
    account,
    activeOrganization,
    loading,
    error,
    refreshAccount,
  } = useAccount();

  if (loading) {
    return <PageSkeleton page="home" />;
  }

  if (error) {
    return (
      <main className="tenant-state-page">
        <section className="tenant-state-card">
          <span className="tenant-state-kicker">Workspace unavailable</span>
          <h1>We could not load your organization.</h1>
          <p>{error}</p>
          <div className="tenant-state-actions">
            <button type="button" onClick={() => void refreshAccount()}>
              Try again
            </button>
            <a href="/">Return home</a>
          </div>
        </section>
      </main>
    );
  }

  if (!account?.organizations.length) {
    return <Navigate to="/onboarding" replace />;
  }

  if (!activeOrganization) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}

function ProtectedRoute({
  featureId,
  children,
}: {
  featureId: string;
  children: React.ReactNode;
}) {
  if (!isFeatureEnabled(featureId)) {
    return <Navigate to="/" replace />;
  }
  return <>{children}</>;
}

function getSkeletonPage(pathname: string): SkeletonPage {
  if (pathname.startsWith(FEATURES.mealPlanner.path)) return 'planner';
  if (pathname.startsWith(FEATURES.recipeBook.path)) return 'recipes';
  if (pathname.startsWith(FEATURES.athleteModule.path)) return 'athlete';
  if (pathname.startsWith(FEATURES.mentalHealth.path)) return 'mental';
  return 'home';
}

function App() {
  const location = useLocation();
  const skeletonPage = getSkeletonPage(location.pathname);
  const isAuthRoute = location.pathname.startsWith('/auth');
  const isWelcomeRoute = location.pathname === '/welcome';
  const isInvitationRoute = location.pathname.startsWith('/invite/');
  const isInitialOnboarding = location.pathname === '/onboarding';
  const hideBottomNav =
    isAuthRoute ||
    isWelcomeRoute ||
    isInvitationRoute ||
    isInitialOnboarding ||
    location.pathname.startsWith('/organizations/');
  const isFocusedWorkflow =
    location.pathname === '/knowledge' ||
    location.pathname.endsWith('/plans');

  return (
    <div className="app-container">
      <main className="main-content">
        <Suspense fallback={<PageSkeleton page={skeletonPage} />}>
          <Routes>
            <Route path="/welcome" element={<WelcomePage />} />
            <Route path="/auth" element={<AuthPage />} />
            <Route path="/auth/callback" element={<AuthCallback />} />
            <Route path="/invite/:token" element={<InvitationPage />} />
            <Route
              path="/onboarding"
              element={
                <AuthenticatedRoute>
                  <OnboardingPage />
                </AuthenticatedRoute>
              }
            />
            <Route
              path="/organizations/new"
              element={
                <AuthenticatedRoute>
                  <OnboardingPage allowAdditionalOrganization />
                </AuthenticatedRoute>
              }
            />
            <Route
              path="/organization/settings"
              element={
                <AuthenticatedRoute>
                  <TenantRoute>
                    <OrganizationSettingsPage />
                  </TenantRoute>
                </AuthenticatedRoute>
              }
            />
            <Route
              path="/clients"
              element={
                <AuthenticatedRoute>
                  <TenantRoute>
                    <ClientListPage />
                  </TenantRoute>
                </AuthenticatedRoute>
              }
            />
            <Route
              path="/clients/:clientId"
              element={
                <AuthenticatedRoute>
                  <TenantRoute>
                    <ClientProfilePage />
                  </TenantRoute>
                </AuthenticatedRoute>
              }
            />
            <Route
              path="/clients/:clientId/plans"
              element={
                <AuthenticatedRoute>
                  <TenantRoute>
                    <PlanStudioPage />
                  </TenantRoute>
                </AuthenticatedRoute>
              }
            />
            <Route
              path="/knowledge"
              element={
                <AuthenticatedRoute>
                  <TenantRoute>
                    <KnowledgeBasePage />
                  </TenantRoute>
                </AuthenticatedRoute>
              }
            />
            <Route
              path="/"
              element={
                <AuthenticatedRoute>
                  <Dashboard />
                </AuthenticatedRoute>
              }
            />
            <Route
              path={FEATURES.mealPlanner.path}
              element={
                <AuthenticatedRoute>
                  <ProtectedRoute featureId="mealPlanner">
                    <PlannerPage />
                  </ProtectedRoute>
                </AuthenticatedRoute>
              }
            />
            <Route
              path={FEATURES.recipeBook.path}
              element={
                <AuthenticatedRoute>
                  <ProtectedRoute featureId="recipeBook">
                    <RecipesPage />
                  </ProtectedRoute>
                </AuthenticatedRoute>
              }
            />
            <Route
              path={FEATURES.athleteModule.path}
              element={
                <AuthenticatedRoute>
                  <ProtectedRoute featureId="athleteModule">
                    <AthletePage />
                  </ProtectedRoute>
                </AuthenticatedRoute>
              }
            />
            <Route
              path={FEATURES.mentalHealth.path}
              element={
                <AuthenticatedRoute>
                  <ProtectedRoute featureId="mentalHealth">
                    <MentalPage />
                  </ProtectedRoute>
                </AuthenticatedRoute>
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </main>

      {!hideBottomNav && !isFocusedWorkflow && <BottomNav />}
      <Analytics />
    </div>
  );
}

export default App;
