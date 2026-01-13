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

import { Routes, Route, Navigate } from 'react-router-dom';
import { FEATURES, isFeatureEnabled } from '../config/features';
import { Dashboard, BottomNav } from '../components';
import { PlannerPage } from '../modules/planner';
import { RecipesPage } from '../modules/recipes';
import { AthletePage } from '../modules/athlete';
import { MentalPage } from '../modules/mental';
import '../App.css';

/**
 * Route guard component
 * Redirects to home if feature is disabled
 * 
 * WHY: Users should never see disabled features
 */
function ProtectedRoute({ 
  featureId, 
  children 
}: { 
  featureId: string; 
  children: React.ReactNode;
}) {
  if (!isFeatureEnabled(featureId)) {
    return <Navigate to="/" replace />;
  }
  return <>{children}</>;
}

function App() {
  return (
    <div className="app-container">
      <main className="main-content">
        <Routes>
          {/* Home / Dashboard - always accessible */}
          <Route path="/" element={<Dashboard />} />

          {/* Meal Planner - Core Feature */}
          <Route
            path={FEATURES.mealPlanner.path}
            element={
              <ProtectedRoute featureId="mealPlanner">
                <PlannerPage />
              </ProtectedRoute>
            }
          />

          {/* Recipe Book - Placeholder (disabled by default) */}
          <Route
            path={FEATURES.recipeBook.path}
            element={
              <ProtectedRoute featureId="recipeBook">
                <RecipesPage />
              </ProtectedRoute>
            }
          />

          {/* Athlete Module - Placeholder (disabled by default) */}
          <Route
            path={FEATURES.athleteModule.path}
            element={
              <ProtectedRoute featureId="athleteModule">
                <AthletePage />
              </ProtectedRoute>
            }
          />

          {/* Mental Health - Placeholder (disabled by default) */}
          <Route
            path={FEATURES.mentalHealth.path}
            element={
              <ProtectedRoute featureId="mentalHealth">
                <MentalPage />
              </ProtectedRoute>
            }
          />

          {/* Catch all - redirect to home */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      
      <BottomNav />
    </div>
  );
}

export default App;
