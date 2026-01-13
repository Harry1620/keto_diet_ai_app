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
    <div className="page-container">
      <div className="page-header">
        <span className="page-icon">📖</span>
        <h1 className="page-title">Recipe Book</h1>
      </div>
      
      <div className="page-card">
        <div className="placeholder-banner">
          <h2>🚧 Coming Soon</h2>
          <p>
            Dietician-approved recipes organized by your health goals.
          </p>
          <ul className="feature-preview-list">
            <li>✨ Weight loss recipes</li>
            <li>✨ Weight gain recipes</li>
            <li>✨ Maintenance recipes</li>
            <li>✨ Detailed nutritional info</li>
          </ul>
        </div>
      </div>
    </div>
  );
}

export default RecipesPage;
