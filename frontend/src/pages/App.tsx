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
import { FEATURES, isFeatureEnabled } from '../config/features';
import BottomNav from '../components/BottomNav';
import PageSkeleton, { type SkeletonPage } from '../components/PageSkeleton';
import '../App.css';

const Dashboard = lazy(() => import('../components/Dashboard'));
const PlannerPage = lazy(() => import('../modules/planner/PlannerPage'));
const RecipesPage = lazy(() => import('../modules/recipes/RecipesPage'));
const AthletePage = lazy(() => import('../modules/athlete/AthletePage'));
const MentalPage = lazy(() => import('../modules/mental/MentalPage'));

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

  return (
    <div className="app-container">
      <main className="main-content">
        <Suspense fallback={<PageSkeleton page={skeletonPage} />}>
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route
              path={FEATURES.mealPlanner.path}
              element={
                <ProtectedRoute featureId="mealPlanner">
                  <PlannerPage />
                </ProtectedRoute>
              }
            />
            <Route
              path={FEATURES.recipeBook.path}
              element={
                <ProtectedRoute featureId="recipeBook">
                  <RecipesPage />
                </ProtectedRoute>
              }
            />
            <Route
              path={FEATURES.athleteModule.path}
              element={
                <ProtectedRoute featureId="athleteModule">
                  <AthletePage />
                </ProtectedRoute>
              }
            />
            <Route
              path={FEATURES.mentalHealth.path}
              element={
                <ProtectedRoute featureId="mentalHealth">
                  <MentalPage />
                </ProtectedRoute>
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </main>

      <BottomNav />
    </div>
  );
}

export default App;
