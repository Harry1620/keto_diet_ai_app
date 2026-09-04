import { PageHeading } from "@/components/ui/page-heading";
import { weeklyMeals } from "@/lib/demo-data";

export default function MealsPage() {
  return (
    <>
      <PageHeading
        title="A week you can actually follow."
        description="Flexible meal ideas built around your preferences and current goals."
        actions={
          <button className="button button-secondary" type="button">
            Print week
          </button>
        }
      />
      <nav className="module-switch">
        <a className="is-active" href="#week">
          Week
        </a>
        <a href="#ideas">Meal ideas</a>
        <a href="#groceries">Groceries</a>
      </nav>
      <section className="meal-week" id="week">
        {weeklyMeals.map(([day, date, breakfast, dinner], index) => (
          <article className={`meal-day ${index === 2 ? "is-today" : ""}`} key={day}>
            <strong>{day}</strong>
            <time>{date}</time>
            <div className="meal-entry">
              <span>Breakfast</span>
              <p>{breakfast}</p>
            </div>
            <div className="meal-entry">
              <span>Dinner</span>
              <p>{dinner}</p>
            </div>
          </article>
        ))}
      </section>
      <section className="panel-flat">
        <div className="panel-header">
          <div>
            <h2>Designed for substitution</h2>
            <p>
              Swap ingredients without breaking the nutritional intent. Live recipe generation
              arrives with provider integration.
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
