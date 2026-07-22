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
import { Routes, Route, Navigate, Outlet, useLocation } from 'react-router-dom';
import { Analytics } from '@vercel/analytics/react';
import { useAccount, useAuth } from '../context';
import { FEATURES, isFeatureEnabled } from '../config/features';
import BottomNav from '../components/BottomNav';
import PageSkeleton, { type SkeletonPage } from '../components/PageSkeleton';
import '../App.css';

const Dashboard = lazy(() => import('../components/Dashboard'));
const PlannerPage = lazy(() => import('../modules/planner/PlannerPage'));
const PersonalPlannerPage = lazy(() => import('../modules/planner/PersonalPlannerPage'));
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
const TeamInvitationPage = lazy(
  () => import('../modules/organization/TeamInvitationPage'),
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
const OrganizationLayout = lazy(() => import('../modules/organization/OrganizationLayout'));
const OrganizationOverviewPage = lazy(() => import('../modules/organization/OrganizationOverviewPage'));
const MyCarePage = lazy(() => import('../modules/care/MyCarePage'));
const ReleasedPlanPage = lazy(() => import('../modules/care/ReleasedPlanPage'));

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

function LegacyOrganizationRedirect({ suffix }: { suffix: string }) {
  const { account, loading } = useAccount();
  if (loading) return <PageSkeleton page="home" />;
  const organization = account?.organizations.find((item) => item.role === 'owner' || item.role === 'practitioner');
  return <Navigate to={organization ? `/orgs/${organization.organization.slug}${suffix}` : '/'} replace />;
}

function OrganizationClinicalRoute() {
  const { activeOrganization, loading } = useAccount();
  if (loading) return <PageSkeleton page="home" />;
  if (!activeOrganization) return <Navigate to="/" replace />;
  if (activeOrganization.role !== 'owner' && activeOrganization.role !== 'practitioner') {
    return <Navigate to={`/orgs/${activeOrganization.organization.slug}`} replace />;
  }
  return <Outlet />;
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
  const isTeamInvitationRoute = location.pathname.startsWith('/team-invite/');
  const isInitialOnboarding = location.pathname === '/onboarding';
  const hideBottomNav =
    isAuthRoute ||
    isWelcomeRoute ||
    isInvitationRoute ||
    isTeamInvitationRoute ||
    isInitialOnboarding ||
    location.pathname.startsWith('/organizations/') ||
    location.pathname.startsWith('/orgs/');
  const isFocusedWorkflow =
    location.pathname === '/knowledge' ||
    location.pathname.endsWith('/plans');

  return (
    <div className="app-container">
      <main className={`main-content ${isAuthRoute ? 'main-content-auth' : ''}`}>
        <Suspense fallback={<PageSkeleton page={skeletonPage} />}>
          <Routes>
            <Route path="/welcome" element={<WelcomePage />} />
            <Route path="/auth" element={<AuthPage />} />
            <Route path="/auth/callback" element={<AuthCallback />} />
            <Route path="/invite/:token" element={<InvitationPage />} />
            <Route path="/team-invite/:token" element={<TeamInvitationPage />} />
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
              element={<AuthenticatedRoute><LegacyOrganizationRedirect suffix="/settings" /></AuthenticatedRoute>}
            />
            <Route
              path="/clients"
              element={<AuthenticatedRoute><LegacyOrganizationRedirect suffix="/clients" /></AuthenticatedRoute>}
            />
            <Route
              path="/clients/:clientId"
              element={<AuthenticatedRoute><LegacyOrganizationRedirect suffix={`/clients/${location.pathname.split('/')[2] || ''}`} /></AuthenticatedRoute>}
            />
            <Route
              path="/clients/:clientId/plans"
              element={<AuthenticatedRoute><LegacyOrganizationRedirect suffix={`/clients/${location.pathname.split('/')[2] || ''}/plans`} /></AuthenticatedRoute>}
            />
            <Route
              path="/knowledge"
              element={<AuthenticatedRoute><LegacyOrganizationRedirect suffix="/knowledge" /></AuthenticatedRoute>}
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
                  <ProtectedRoute featureId="mealPlanner"><PersonalPlannerPage /></ProtectedRoute>
                </AuthenticatedRoute>
              }
            />
            <Route path="/care" element={<AuthenticatedRoute><MyCarePage /></AuthenticatedRoute>} />
            <Route path="/care/:clientId" element={<AuthenticatedRoute><MyCarePage /></AuthenticatedRoute>} />
            <Route path="/care/:clientId/plans/:planId" element={<AuthenticatedRoute><ReleasedPlanPage /></AuthenticatedRoute>} />
            <Route path="/orgs/:orgSlug" element={<AuthenticatedRoute><OrganizationLayout /></AuthenticatedRoute>}>
              <Route index element={<OrganizationOverviewPage />} />
              <Route element={<OrganizationClinicalRoute />}>
                <Route path="clients" element={<ClientListPage />} />
                <Route path="clients/:clientId" element={<ClientProfilePage />} />
                <Route path="clients/:clientId/plans" element={<PlanStudioPage />} />
                <Route path="plans" element={<ProtectedRoute featureId="mealPlanner"><PlannerPage /></ProtectedRoute>} />
              </Route>
              <Route path="knowledge" element={<KnowledgeBasePage />} />
              <Route path="team" element={<OrganizationSettingsPage />} />
              <Route path="settings" element={<OrganizationSettingsPage />} />
            </Route>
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
