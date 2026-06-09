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
import { useAccount, useAuth } from '../context';
import { FEATURES, isFeatureEnabled } from '../config/features';
import BottomNav from '../components/BottomNav';
import PageSkeleton, { type SkeletonPage } from '../components/PageSkeleton';
import TenantHeader from '../components/TenantHeader';
import '../App.css';

const Dashboard = lazy(() => import('../components/Dashboard'));
const PlannerPage = lazy(() => import('../modules/planner/PlannerPage'));
const RecipesPage = lazy(() => import('../modules/recipes/RecipesPage'));
const AthletePage = lazy(() => import('../modules/athlete/AthletePage'));
const MentalPage = lazy(() => import('../modules/mental/MentalPage'));
const AuthPage = lazy(() => import('../modules/auth/AuthPage'));
const AuthCallback = lazy(() => import('../modules/auth/AuthCallback'));
const OnboardingPage = lazy(
  () => import('../modules/onboarding/OnboardingPage'),
);
const OrganizationSettingsPage = lazy(
  () => import('../modules/organization/OrganizationSettingsPage'),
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
        to="/auth"
        replace
        state={{ from: `${location.pathname}${location.search}` }}
      />
    );
  }

  return <>{children}</>;
}

function TenantRoute({ children }: { children: React.ReactNode }) {
  const { account, loading, error } = useAccount();

  if (loading) {
    return <PageSkeleton page="home" />;
  }

  if (error) {
    return (
      <div className="route-error">
        <h1>Unable to load your workspace</h1>
        <p>{error}</p>
      </div>
    );
  }

  if (!account?.organizations.length) {
    return <Navigate to="/onboarding" replace />;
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
  const { user } = useAuth();
  const { account } = useAccount();
  const skeletonPage = getSkeletonPage(location.pathname);
  const isAuthRoute = location.pathname.startsWith('/auth');
  const isInitialOnboarding = location.pathname === '/onboarding';
  const showTenantHeader =
    Boolean(user && account?.organizations.length) &&
    !isAuthRoute &&
    !isInitialOnboarding;
  const hideBottomNav =
    isAuthRoute ||
    isInitialOnboarding ||
    location.pathname.startsWith('/organization') ||
    location.pathname.startsWith('/organizations/');

  return (
    <div className="app-container">
      {showTenantHeader && <TenantHeader />}
      <main className="main-content">
        <Suspense fallback={<PageSkeleton page={skeletonPage} />}>
          <Routes>
            <Route path="/auth" element={<AuthPage />} />
            <Route path="/auth/callback" element={<AuthCallback />} />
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
                  <TenantRoute>
                    <OnboardingPage allowAdditionalOrganization />
                  </TenantRoute>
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
              path="/"
              element={
                <AuthenticatedRoute>
                  <TenantRoute>
                    <Dashboard />
                  </TenantRoute>
                </AuthenticatedRoute>
              }
            />
            <Route
              path={FEATURES.mealPlanner.path}
              element={
                <AuthenticatedRoute>
                  <TenantRoute>
                    <ProtectedRoute featureId="mealPlanner">
                      <PlannerPage />
                    </ProtectedRoute>
                  </TenantRoute>
                </AuthenticatedRoute>
              }
            />
            <Route
              path={FEATURES.recipeBook.path}
              element={
                <AuthenticatedRoute>
                  <TenantRoute>
                    <ProtectedRoute featureId="recipeBook">
                      <RecipesPage />
                    </ProtectedRoute>
                  </TenantRoute>
                </AuthenticatedRoute>
              }
            />
            <Route
              path={FEATURES.athleteModule.path}
              element={
                <AuthenticatedRoute>
                  <TenantRoute>
                    <ProtectedRoute featureId="athleteModule">
                      <AthletePage />
                    </ProtectedRoute>
                  </TenantRoute>
                </AuthenticatedRoute>
              }
            />
            <Route
              path={FEATURES.mentalHealth.path}
              element={
                <AuthenticatedRoute>
                  <TenantRoute>
                    <ProtectedRoute featureId="mentalHealth">
                      <MentalPage />
                    </ProtectedRoute>
                  </TenantRoute>
                </AuthenticatedRoute>
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </main>

      {!hideBottomNav && <BottomNav />}
    </div>
  );
}

export default App;
