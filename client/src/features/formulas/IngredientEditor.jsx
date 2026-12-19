// Editable list of ingredient rows, with a running total that must reach 100%.
// ingredients: [{ name, percent }] with string values.
import { Plus, Trash2 } from "lucide-react";
import { ingredientTotal } from "./mix.js";

export default function IngredientEditor({ ingredients, onChange, error }) {
  const update = (index, key, value) =>
    onChange(ingredients.map((item, itemIndex) => (itemIndex === index ? { ...item, [key]: value } : item)));
  const add = () => onChange([...ingredients, { name: "", percent: "" }]);
  const remove = (index) => onChange(ingredients.filter((_, itemIndex) => itemIndex !== index));

  const total = ingredientTotal(ingredients);
  const difference = Math.round((100 - total) * 100) / 100;
  const status = difference === 0 ? "complete" : difference > 0 ? "short" : "over";
  const statusText = status === "complete" ? "Adds up to 100%" : status === "short" ? `${difference}% still to add` : `${-difference}% too much`;

  return (
    <fieldset className="mix-editor full" aria-describedby="mix-total">
      <legend className="field-label">Ingredients</legend>
      <div className="mix-head" aria-hidden="true">
        <span>Ingredient</span>
        <span>Share of the feed</span>
      </div>
      <ol className="mix-rows">
        {ingredients.map((ingredient, index) => {
          const name = ingredient.name.trim() || `ingredient ${index + 1}`;
          return (
            <li className="mix-row" key={index}>
              <input
                aria-label={`Ingredient ${index + 1} name`}
                value={ingredient.name}
                maxLength={80}
                placeholder="e.g. Maize"
                onChange={(event) => update(index, "name", event.target.value)}
              />
              <div className="mix-percent">
                <input
                  aria-label={`Ingredient ${index + 1} percentage`}
                  type="number" min="0" max="100" step="0.01" inputMode="decimal"
                  value={ingredient.percent}
                  placeholder="0"
                  onChange={(event) => update(index, "percent", event.target.value)}
                />
                <span aria-hidden="true">%</span>
              </div>
              <button className="icon-button" type="button" onClick={() => remove(index)} disabled={ingredients.length === 1} aria-label={`Remove ${name}`}>
                <Trash2 size={16} aria-hidden="true" />
              </button>
            </li>
          );
        })}
      </ol>
      <button className="ghost-button mix-add" type="button" onClick={add} disabled={ingredients.length >= 30}>
        <Plus size={16} aria-hidden="true" />
        Add ingredient
      </button>

      <div className={`mix-total is-${status}`} id="mix-total" aria-live="polite">
        <span className="progress" aria-hidden="true">
          <span className="progress-fill" style={{ width: `${Math.min(total, 100)}%` }} />
        </span>
        <span><strong>Total {total}%</strong> · {statusText}</span>
      </div>
      {error && <span className="form-field-error">{error}</span>}
    </fieldset>
  );
}
