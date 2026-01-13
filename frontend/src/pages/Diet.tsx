import "../App.css";

function Diet() {
  return (
    <div className="page-container">
      <div className="page-header">
        <span className="page-icon">🥗</span>
        <h1 className="page-title">Diet Planner</h1>
      </div>
      <div className="page-card">
        <h2>Your Meal Plan</h2>
        <p className="page-desc">
          Create personalized meal plans based on your health goals and preferences.
        </p>
        <div className="placeholder-content">
          <p>🍳 Breakfast suggestions</p>
          <p>🥗 Lunch ideas</p>
          <p>🍲 Dinner recipes</p>
          <p>🍎 Healthy snacks</p>
        </div>
      </div>
    </div>
  );
}

export default Diet;
