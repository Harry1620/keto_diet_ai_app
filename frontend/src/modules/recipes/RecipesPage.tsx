/**
 * ==============================================================================
 * RECIPE BOOK PAGE - PLACEHOLDER
 * ==============================================================================
 * 
 * PLACEHOLDER - NOT IMPLEMENTED
 * 
 * This page will display the recipe book when implemented.
 * Currently shows a "coming soon" placeholder.
 * 
 * PLANNED UI:
 * - Category tabs (Weight Loss, Gain, Maintain)
 * - Recipe cards with images
 * - Search and filter bar
 * - Recipe detail modal/page
 * 
 * ==============================================================================
 */

import '../../App.css';

function RecipesPage() {
  return (
    <div className="planner-page">
      <div className="planner-header">
        <span className="page-icon">RECIPE LAB</span>
        <h1 className="page-title">Recipe Atlas</h1>
        <p className="page-subtitle">Your guided culinary playbook is being crafted.</p>
      </div>
      
      <div className="planner-card planner-plan-card fade-in">
        <div className="placeholder-banner recipe-coming-soon-banner">
          <h2>Coming Soon</h2>
          <p>
            Dietician-approved recipes organized by your body goals and food style.
          </p>
          <ul className="feature-preview-list">
            <li>Adaptive meal libraries by goal</li>
            <li>Ingredient swaps for vegetarian and mixed plans</li>
            <li>Macro-first cooking cards with prep timing</li>
            <li>Smart shopping lists and pantry batching</li>
          </ul>
          <p className="form-hint" style={{ marginTop: 18 }}>
            Until launch, use Meal Planner for personalized day-by-day meal guidance.
          </p>
        </div>
      </div>
    </div>
  );
}

export default RecipesPage;
