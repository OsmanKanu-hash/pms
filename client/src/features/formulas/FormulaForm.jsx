import FormButtons from "../../components/FormButtons.jsx";
import IngredientEditor from "./IngredientEditor.jsx";

// Sum of the percentages typed so far.
export function ingredientTotal(ingredients) {
  const total = ingredients.reduce((sum, item) => sum + (Number(item.percent) || 0), 0);
  return Math.round(total * 100) / 100;
}

export default function FormulaForm({ form, onSubmit, isSaving }) {
  const { values, field, setField } = form;
  const total = ingredientTotal(values.ingredients);

  return (
    <form className="formula-form" onSubmit={onSubmit}>
      <label>
        Stage
        <input value={values.stage} onChange={field("stage")} placeholder="Starter Stage" required />
      </label>
      <label>
        Age range
        <input value={values.ageRange} onChange={field("ageRange")} placeholder="Week 0-6" required />
      </label>
      <IngredientEditor ingredients={values.ingredients} onChange={(ingredients) => setField("ingredients", ingredients)} />
      <p className={total === 100 ? "formula-total ok" : "formula-total"}>
        Total: <strong>{total}%</strong>
        {total !== 100 && " (must be 100%)"}
      </p>
      <FormButtons isEditing={form.isEditing} isSaving={isSaving} addLabel="Add formula" saveLabel="Save formula" onCancel={form.reset} />
    </form>
  );
}
