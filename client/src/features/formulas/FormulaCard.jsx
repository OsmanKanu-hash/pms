// One formula with a bar for each ingredient. `actions` is the edit/delete buttons, if allowed.
export default function FormulaCard({ formula, actions }) {
  return (
    <article className="formula-card">
      <div className="card-heading">
        <div>
          <h3>{formula.stage}</h3>
          <p>{formula.ageRange}</p>
        </div>
        {actions}
      </div>
      {formula.ingredients.map((ingredient) => (
        <div className="ingredient" key={ingredient.name}>
          <span>{ingredient.name}</span>
          <div className="bar-track" role="img" aria-label={`${ingredient.name}: ${ingredient.percent}%`}>
            <span className="bar-fill" style={{ width: `${Math.min(ingredient.percent, 100)}%` }} />
          </div>
          <strong>{ingredient.percent}%</strong>
        </div>
      ))}
    </article>
  );
}
