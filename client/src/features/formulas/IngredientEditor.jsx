import { Plus, Trash2 } from "lucide-react";

// Editable list of ingredient rows. ingredients: [{ name, percent }] with string values.
export default function IngredientEditor({ ingredients, onChange }) {
  const update = (index, key, value) =>
    onChange(ingredients.map((item, itemIndex) => (itemIndex === index ? { ...item, [key]: value } : item)));
  const add = () => onChange([...ingredients, { name: "", percent: "" }]);
  const remove = (index) => onChange(ingredients.filter((_, itemIndex) => itemIndex !== index));

  return (
    <div className="ingredient-editor">
      {ingredients.map((ingredient, index) => (
        <div className="ingredient-row" key={index}>
          <input aria-label="Ingredient name" value={ingredient.name} onChange={(event) => update(index, "name", event.target.value)} placeholder="Ingredient" />
          <input
            aria-label="Ingredient percentage"
            type="number"
            min="0"
            max="100"
            step="0.01"
            value={ingredient.percent}
            onChange={(event) => update(index, "percent", event.target.value)}
            placeholder="%"
          />
          <button className="icon-button danger" type="button" onClick={() => remove(index)} title="Remove ingredient" aria-label="Remove ingredient">
            <Trash2 size={16} />
          </button>
        </div>
      ))}
      <button className="secondary-button" type="button" onClick={add}>
        <Plus size={18} />
        Add ingredient
      </button>
    </div>
  );
}
