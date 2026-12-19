// One feed formula: a bar showing how the feed is made up, and the
// ingredients with their shares. `actions` is the edit/delete buttons, if allowed.
import Card from "../../components/Card.jsx";
import { ingredientColor } from "./mix.js";

export default function FormulaCard({ formula, actions }) {
  const summary = formula.ingredients.map((item) => `${item.name} ${item.percent}%`).join(", ");
  return (
    <Card title={formula.stage} description={formula.ageRange} actions={actions} className="formula-mix-card">
      <div className="mix-bar" role="img" aria-label={`Mix: ${summary}`}>
        {formula.ingredients.map((item, index) => (
          <span key={item.name} style={{ width: `${item.percent}%`, background: ingredientColor(index) }} />
        ))}
      </div>
      <ul className="mix-legend">
        {formula.ingredients.map((item, index) => (
          <li key={item.name}>
            <i style={{ background: ingredientColor(index) }} aria-hidden="true" />
            <span>{item.name}</span>
            <strong>{item.percent}%</strong>
          </li>
        ))}
      </ul>
    </Card>
  );
}
