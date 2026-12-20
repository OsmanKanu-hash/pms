// Feed formulas: what each feed stage is made of. Formulas are added and
// edited in a dialog; each one shows as a card with its mix.
import { Plus, Sprout } from "lucide-react";
import { useAuth } from "../../auth/AuthContext.jsx";
import Card from "../../components/Card.jsx";
import Dialog from "../../components/Dialog.jsx";
import EmptyState from "../../components/EmptyState.jsx";
import Notice from "../../components/Notice.jsx";
import RowActions from "../../components/RowActions.jsx";
import { useRecordDialog } from "../../hooks/useRecordDialog.js";
import PageActions from "../../layout/PageActions.jsx";
import FormulaCard from "./FormulaCard.jsx";
import FormulaForm from "./FormulaForm.jsx";
import { filledIngredients, ingredientTotal } from "./mix.js";
import { useFormulaMutations, useFormulas } from "./useFormulas.js";

const emptyFormula = () => ({
  stage: "",
  ageRange: "",
  ingredients: [{ name: "", percent: "" }, { name: "", percent: "" }],
});

function validate(values) {
  const rows = filledIngredients(values.ingredients);
  const names = rows.map((item) => item.name.trim().toLowerCase());
  let ingredients = "";
  if (!rows.length) ingredients = "Add at least one ingredient.";
  else if (rows.some((item) => !item.name.trim())) ingredients = "Give every ingredient a name.";
  else if (rows.some((item) => !(Number(item.percent) > 0) || Number(item.percent) > 100)) ingredients = "Give every ingredient a share between 0 and 100%.";
  // Shares are saved to two decimal places, so more would be rounded on saving.
  else if (rows.some((item) => Math.abs(Number(item.percent) * 100 - Math.round(Number(item.percent) * 100)) > 1e-6)) ingredients = "Use at most two decimal places for each share.";
  else if (new Set(names).size !== names.length) ingredients = "Each ingredient should be listed once.";
  else if (ingredientTotal(rows) !== 100) ingredients = "The shares must add up to exactly 100%.";
  return {
    stage: !values.stage.trim() && "Enter the feed stage, e.g. Starter.",
    ageRange: !values.ageRange.trim() && "Enter the ages this feed is for.",
    ingredients,
  };
}

export default function FormulaPage() {
  const canEdit = useAuth().canWrite("formula");
  const query = useFormulas();
  const formulas = query.data ?? [];

  const editor = useRecordDialog({
    mutations: useFormulaMutations(),
    createEmpty: emptyFormula,
    validate,
    toPayload: (values) => ({
      stage: values.stage.trim(),
      ageRange: values.ageRange.trim(),
      ingredients: filledIngredients(values.ingredients).map((item) => ({ name: item.name.trim(), percent: Number(item.percent) })),
    }),
    messages: { created: "Formula added.", updated: "Formula saved.", removed: "Formula deleted." },
  });

  const addButton = (
    <button className="primary-button" type="button" onClick={() => editor.openCreate()}>
      <Plus size={16} aria-hidden="true" />
      Add formula
    </button>
  );

  return (
    <div className="page-stack">
      {canEdit && <PageActions>{addButton}</PageActions>}
      {query.error && <Notice tone="error">{query.error.message}</Notice>}
      <Notice tone="error">{editor.pageError}</Notice>

      {query.isLoading ? (
        <div className="formula-cards" aria-hidden="true">
          {[0, 1, 2].map((index) => <div key={index} className="card"><div className="skeleton-stack"><span className="loading-skeleton" /><span className="loading-skeleton" /><span className="loading-skeleton" /></div></div>)}
        </div>
      ) : formulas.length ? (
        <div className="formula-cards">
          {formulas.map((formula) => (
            <FormulaCard
              key={formula.id}
              formula={formula}
              actions={canEdit && (
                <RowActions
                  label={`${formula.stage} formula`}
                  onEdit={() => editor.openEdit(formula.id, {
                    stage: formula.stage,
                    ageRange: formula.ageRange,
                    ingredients: formula.ingredients.map((item) => ({ name: item.name, percent: String(item.percent) })),
                  })}
                  onDelete={() => editor.removeRecord(formula.id)}
                  confirmTitle={`Delete the ${formula.stage} formula?`}
                  confirmMessage="The formula and its ingredient list will be removed."
                />
              )}
            />
          ))}
        </div>
      ) : (
        <Card>
          <EmptyState
            icon={Sprout}
            title="No feed formulas yet"
            description={canEdit ? "Add a formula for each feed stage, with the share of every ingredient." : "Feed formulas appear here once they are added."}
            action={canEdit && addButton}
          />
        </Card>
      )}

      <Dialog
        open={editor.isOpen}
        size="lg"
        title={editor.isEditing ? "Edit formula" : "Add formula"}
        description="List each ingredient with its share of the feed by weight. The shares must add up to 100%."
        onClose={editor.close}
        dismissible={!editor.isSaving}
      >
        <FormulaForm editor={editor} />
      </Dialog>
    </div>
  );
}
