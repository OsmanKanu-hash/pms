import { useState } from "react";
import { Sprout } from "lucide-react";
import { useAuth } from "../../auth/AuthContext.jsx";
import Module from "../../components/Module.jsx";
import Notice from "../../components/Notice.jsx";
import QueryState from "../../components/QueryState.jsx";
import RowActions from "../../components/RowActions.jsx";
import { useCrudForm } from "../../hooks/useCrudForm.js";
import FormulaCard from "./FormulaCard.jsx";
import FormulaForm, { ingredientTotal } from "./FormulaForm.jsx";
import { useFormulaMutations, useFormulas } from "./useFormulas.js";

const emptyFormula = () => ({
  stage: "",
  ageRange: "",
  ingredients: [
    { name: "Maize", percent: "" },
    { name: "", percent: "" },
  ],
});

export default function FormulaPage() {
  const canEdit = useAuth().canWrite("formula");
  const query = useFormulas();
  const formulas = query.data ?? [];
  const { save, remove, error, clearError, isSaving } = useFormulaMutations();
  const form = useCrudForm(emptyFormula);
  const [formError, setFormError] = useState("");

  async function submit(event) {
    event.preventDefault();
    clearError();
    // Rows left completely blank are ignored.
    const ingredients = form.values.ingredients
      .filter((item) => item.name.trim() || item.percent !== "")
      .map((item) => ({ name: item.name.trim(), percent: Number(item.percent) }));
    if (ingredientTotal(ingredients) !== 100) {
      setFormError("The ingredients must add up to 100%.");
      return;
    }
    setFormError("");
    const saved = await save(form.editingId, { stage: form.values.stage, ageRange: form.values.ageRange, ingredients });
    if (saved) form.reset();
  }

  function edit(formula) {
    setFormError("");
    form.startEdit(formula.id, {
      stage: formula.stage,
      ageRange: formula.ageRange,
      ingredients: formula.ingredients.map((item) => ({ name: item.name, percent: String(item.percent) })),
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function removeFormula(formula) {
    if (form.editingId === formula.id) form.reset();
    await remove(formula.id);
  }

  return (
    <Module title="Feed Formula Guide" icon={Sprout}>
      {canEdit && <FormulaForm form={form} onSubmit={submit} isSaving={isSaving} />}
      <Notice tone="error">{formError || error}</Notice>
      <QueryState queries={[query]} />
      {query.isSuccess && formulas.length === 0 && <p className="chart-empty">No feed formulas yet.</p>}
      <div className="formula-grid">
        {formulas.map((formula) => (
          <FormulaCard
            key={formula.id}
            formula={formula}
            actions={canEdit && <RowActions onEdit={() => edit(formula)} onDelete={() => removeFormula(formula)} confirmTitle="Delete this formula?" />}
          />
        ))}
      </div>
    </Module>
  );
}
