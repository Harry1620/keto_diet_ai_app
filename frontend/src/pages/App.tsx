import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { Analytics } from '@vercel/analytics/react';
import { FEATURES, isFeatureEnabled } from '../config/features';
import BottomNav from '../components/BottomNav';
import PageSkeleton, { type SkeletonPage } from '../components/PageSkeleton';
import '../App.css';

const Dashboard = lazy(() => import('../components/Dashboard'));
const PersonalPlannerPage = lazy(
  () => import('../modules/planner/PersonalPlannerPage'),
);
const AthletePage = lazy(() => import('../modules/athlete/AthletePage'));
const MentalPage = lazy(() => import('../modules/mental/MentalPage'));

function FeatureRoute({
  featureId,
  children,
}: {
  featureId: string;
  children: React.ReactNode;
}) {
  return isFeatureEnabled(featureId) ? children : <Navigate to="/" replace />;
}

function getSkeletonPage(pathname: string): SkeletonPage {
  if (pathname.startsWith(FEATURES.mealPlanner.path)) return 'planner';
  if (pathname.startsWith(FEATURES.athleteModule.path)) return 'athlete';
  if (pathname.startsWith(FEATURES.mentalHealth.path)) return 'mental';
  return 'home';
}

function App() {
  const location = useLocation();

  return (
    <div className="app-container">
      <main className="main-content">
        <Suspense fallback={<PageSkeleton page={getSkeletonPage(location.pathname)} />}>
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route
              path={FEATURES.mealPlanner.path}
              element={
                <FeatureRoute featureId="mealPlanner">
                  <PersonalPlannerPage />
                </FeatureRoute>
              }
            />
            <Route
              path={FEATURES.mentalHealth.path}
              element={
                <FeatureRoute featureId="mentalHealth">
                  <MentalPage />
                </FeatureRoute>
              }
            />
            <Route
              path={FEATURES.athleteModule.path}
              element={
                <FeatureRoute featureId="athleteModule">
                  <AthletePage />
                </FeatureRoute>
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </main>

      <BottomNav />
      <Analytics />
    </div>
  );
}

export default App;
