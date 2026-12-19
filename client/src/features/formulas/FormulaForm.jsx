// Add / edit form for a feed formula, shown in the Formula page dialog.
// editor comes from useRecordDialog.
import Field from "../../components/Field.jsx";
import FormActions from "../../components/FormActions.jsx";
import Notice from "../../components/Notice.jsx";
import IngredientEditor from "./IngredientEditor.jsx";

// Kept for anything that still imports it from here.
export { ingredientTotal } from "./mix.js";

export default function FormulaForm({ editor }) {
  const { values, field, fieldErrors: errors } = editor;

  return (
    <form onSubmit={editor.submit} noValidate>
      <Notice tone="error">{editor.formError}</Notice>
      <div className="form-fields">
        <Field label="Stage" error={errors.stage}>
          <input value={values.stage} onChange={field("stage")} maxLength={80} placeholder="e.g. Starter" />
        </Field>
        <Field label="Age range" error={errors.ageRange}>
          <input value={values.ageRange} onChange={field("ageRange")} maxLength={80} placeholder="e.g. Week 0–6" />
        </Field>
        <IngredientEditor ingredients={values.ingredients} onChange={(ingredients) => editor.setValue("ingredients", ingredients)} error={errors.ingredients} />
      </div>
      <FormActions onCancel={editor.close} isSaving={editor.isSaving} submitLabel={editor.isEditing ? "Save changes" : "Add formula"} />
    </form>
  );
}
