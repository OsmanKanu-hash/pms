// Feed formulas: what each feed stage is made of. Totals at the top, the
// formulas as a table (search, pages) with each one's mix as a bar, the chosen
// formula broken down for a 100 kg mix, and how often each ingredient is used.
// Formulas are added and edited in a dialog. Same layout as the Birds page: on
// a large enough window the page fills it exactly and the table shows the
// formulas that fit and pages through the rest.
import { Blend, ClipboardList, Layers, PieChart, Plus, Sprout, Wheat } from "lucide-react";
import { useMemo, useState } from "react";
import { useAuth } from "../../auth/AuthContext.jsx";
import Card from "../../components/Card.jsx";
import CardHeading from "../../components/CardHeading.jsx";
import DonutChart from "../../components/charts/DonutChart.jsx";
import Dialog from "../../components/Dialog.jsx";
import EmptyState from "../../components/EmptyState.jsx";
import HeadlineCard from "../../components/HeadlineCard.jsx";
import Notice from "../../components/Notice.jsx";
import Pagination from "../../components/Pagination.jsx";
import RowActions from "../../components/RowActions.jsx";
import SearchInput from "../../components/SearchInput.jsx";
import Table from "../../components/Table.jsx";
import { useFitToWindow, useItemsThatFit } from "../../hooks/useFitToWindow.js";
import { useListControls } from "../../hooks/useListControls.js";
import { useRecordDialog } from "../../hooks/useRecordDialog.js";
import PageActions from "../../layout/PageActions.jsx";
import { formatNumber } from "../../lib/format.js";
import FormulaForm from "./FormulaForm.jsx";
import { filledIngredients, ingredientColor, ingredientTotal } from "./mix.js";
import { useFormulaMutations, useFormulas } from "./useFormulas.js";

const DEFAULT_PAGE_SIZE = 10;
const USE_ROW_HEIGHT = 50; // a row in "Ingredient use" and the gap after it
const MORE_NOTE_HEIGHT = 26;
const MIX_SIZE_KG = 100;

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

const keyOf = (name) => name.trim().toLowerCase();
const percentText = (value) => `${formatNumber(Number(value))}%`;
const byShare = (ingredients) => [...ingredients].sort((left, right) => Number(right.percent) - Number(left.percent));

// Every ingredient across the formulas: how many formulas use it and its
// average share where used, the most used first. Its place in this order
// gives it its colour, so an ingredient has the same colour everywhere.
function ingredientUse(formulas) {
  const all = new Map();
  for (const formula of formulas) {
    for (const item of formula.ingredients) {
      const key = keyOf(item.name);
      const entry = all.get(key) ?? { key, name: item.name, count: 0, total: 0, low: Infinity, high: 0 };
      const share = Number(item.percent) || 0;
      entry.count += 1;
      entry.total += share;
      entry.low = Math.min(entry.low, share);
      entry.high = Math.max(entry.high, share);
      all.set(key, entry);
    }
  }
  return [...all.values()]
    .map((entry) => ({ ...entry, average: Math.round((entry.total / entry.count) * 10) / 10 }))
    .sort((left, right) => right.total - left.total || left.name.localeCompare(right.name))
    .map((entry, index) => ({ ...entry, color: ingredientColor(index) }));
}

export default function FormulaPage() {
  const canEdit = useAuth().canWrite("formula");
  const query = useFormulas();
  const formulas = useMemo(() => query.data ?? [], [query.data]);
  const loading = query.isLoading;
  const [pageRef, areaRef, fit, rowsThatFit] = useFitToWindow(loading, { minRows: 4 });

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

  const list = useListControls(formulas, {
    pageSize: rowsThatFit ?? DEFAULT_PAGE_SIZE,
    matches: (formula, search) => !search
      || [formula.stage, formula.ageRange, ...formula.ingredients.map((item) => item.name)].some((value) => String(value).toLowerCase().includes(search)),
  });

  const use = useMemo(() => ingredientUse(formulas), [formulas]);
  const colorOf = useMemo(() => Object.fromEntries(use.map((entry) => [entry.key, entry.color])), [use]);
  const main = use[0];
  const counts = formulas.map((formula) => formula.ingredients.length);
  const fewest = counts.length ? Math.min(...counts) : 0;
  const most = counts.length ? Math.max(...counts) : 0;
  const averageCount = counts.length ? Math.round((counts.reduce((sum, count) => sum + count, 0) / counts.length) * 10) / 10 : 0;

  // The formula broken down in the side card: the one chosen in the table, else the first.
  const [chosenId, setChosenId] = useState(null);
  const chosen = formulas.find((formula) => formula.id === chosenId) ?? formulas[0];
  const chosenSegments = (chosen ? byShare(chosen.ingredients) : []).map((item) => ({
    key: keyOf(item.name),
    label: item.name,
    value: (Number(item.percent) * MIX_SIZE_KG) / 100,
    color: colorOf[keyOf(item.name)],
  }));

  const [useBoxRef, useThatFit] = useItemsThatFit(fit, USE_ROW_HEIGHT, { reserve: MORE_NOTE_HEIGHT, total: use.length });
  const shownUse = useThatFit === null || useThatFit >= use.length ? use : use.slice(0, useThatFit);

  const addButton = (
    <button className="primary-button" type="button" onClick={() => editor.openCreate()}>
      <Plus size={16} aria-hidden="true" />
      Add formula
    </button>
  );

  const actionsFor = (formula) => canEdit && (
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
  );

  const empty = list.isFiltering ? (
    <EmptyState icon={Sprout} title="No matching formulas" description="Try a different stage or ingredient."
      action={<button className="secondary-button" type="button" onClick={list.clear}>Clear search</button>} />
  ) : (
    <EmptyState
      icon={Sprout}
      title="No feed formulas yet"
      description={canEdit ? "Add a formula for each feed stage, with the share of every ingredient." : "Feed formulas appear here once they are added."}
      action={canEdit && addButton}
    />
  );

  return (
    <div
      ref={pageRef}
      className={`page-stack record-page formulas ${fit ? "is-fit" : ""}`.trim()}
      style={fit ? { height: fit.height, marginBottom: fit.marginBottom } : undefined}
    >
      {canEdit && <PageActions>{addButton}</PageActions>}
      {query.error && <Notice tone="error">{query.error.message}</Notice>}
      <Notice tone="error">{editor.pageError}</Notice>

      <section className="headline-stats" aria-label="Formula totals">
        <HeadlineCard
          label="Feed formulas" icon={ClipboardList} loading={loading}
          value={formatNumber(formulas.length)}
          hint={formulas.length === 1 ? "One feed stage covered" : `${formatNumber(formulas.length)} feed stages covered`}
        />
        <HeadlineCard
          label="Ingredients used" icon={Layers} loading={loading}
          value={formatNumber(use.length)}
          hint="Across all formulas"
        />
        <HeadlineCard
          label="Main ingredient" icon={Wheat} loading={loading} textValue
          value={main ? main.name : "None yet"}
          hint={main ? `${main.low === main.high ? percentText(main.low) : `${percentText(main.low)}–${percentText(main.high)}`} of the mix · in ${main.count} of ${formulas.length}` : "Add a formula to see it"}
        />
        <HeadlineCard
          label="Ingredients per mix" icon={Blend} loading={loading}
          value={formatNumber(averageCount)}
          hint={!counts.length ? "No formulas yet" : fewest === most ? `Every formula has ${fewest}` : `From ${fewest} to ${most}`}
        />
      </section>

      <div className="record-layout">
        <Card flush className="record-list" aria-label="Feed formulas">
          <header className="record-list-head">
            <h2 className="card-title">
              <CardHeading icon={Sprout} note={!loading && `${formatNumber(list.filtered.length)} ${list.filtered.length === 1 ? "formula" : "formulas"}`}>Feed formulas</CardHeading>
            </h2>
            <SearchInput label="Search formulas" placeholder="Search stage or ingredient" value={list.search} onChange={list.setSearch} />
          </header>
          <div ref={areaRef} className="record-table">
            <Table
              caption="Feed formulas"
              headers={["Formula", "Mix", "Ingredients"]}
              numericColumns={[2]}
              showActions={canEdit}
              loading={loading}
              stackOnMobile
              empty={empty}
              rows={list.visible.map((formula) => {
                const sorted = byShare(formula.ingredients);
                const summary = sorted.map((item) => `${item.name} ${percentText(item.percent)}`).join(", ");
                const selected = formula.id === chosen?.id;
                return {
                  key: formula.id,
                  cells: [
                    <button key="formula" type="button" className="formula-pick" aria-pressed={selected} onClick={() => setChosenId(formula.id)}
                      title={`Show the ${formula.stage} mix`}>
                      <span className="formula-pick-icon" aria-hidden="true"><Sprout size={17} /></span>
                      <span className="bird-batch-text">
                        <strong>{formula.stage}</strong>
                        <span>{formula.ageRange}</span>
                      </span>
                    </button>,
                    <span key="mix" className="formula-mix">
                      <span className="mix-bar" role="img" aria-label={`Mix: ${summary}`}>
                        {formula.ingredients.map((item) => (
                          <span key={item.name} title={`${item.name} ${percentText(item.percent)}`} style={{ width: `${item.percent}%`, background: colorOf[keyOf(item.name)] }} />
                        ))}
                      </span>
                      <span className="formula-mix-text" title={summary}>
                        {sorted.slice(0, 4).map((item) => `${item.name} ${percentText(item.percent)}`).join(" · ")}
                        {sorted.length > 4 ? ` · +${sorted.length - 4} more` : ""}
                      </span>
                    </span>,
                    <span key="count" className="age-chip">{formula.ingredients.length}</span>,
                  ],
                  actions: actionsFor(formula),
                };
              })}
            />
          </div>
          {!loading && <Pagination page={list.page} pageSize={list.pageSize} total={list.filtered.length} onPageChange={list.setPage} label="Formula pages" />}
        </Card>

        <div className="record-aside">
          <Card
            title={<CardHeading icon={PieChart}>Mix for {MIX_SIZE_KG} kg</CardHeading>}
            description={chosen ? `${chosen.stage} · ${chosen.ageRange}. Choose another in the table.` : "Choose a formula in the table."}
          >
            {loading ? (
              <div className="skeleton-stack" aria-hidden="true">
                <span className="loading-skeleton" /><span className="loading-skeleton" /><span className="loading-skeleton" />
              </div>
            ) : chosen ? (
              <DonutChart
                segments={chosenSegments}
                formatValue={(kg) => `${formatNumber(Math.round(kg * 10) / 10)} kg`}
                centerLabel="Per mix"
                caption={`${chosen.stage}: kilograms of each ingredient in a ${MIX_SIZE_KG} kg mix`}
              />
            ) : (
              <p className="card-empty-text">No formulas yet.</p>
            )}
          </Card>

          <Card title={<CardHeading icon={Layers}>Ingredient use</CardHeading>} description="Most used first, with its average share.">
            {loading ? (
              <div className="skeleton-stack" aria-hidden="true"><span className="loading-skeleton" /><span className="loading-skeleton" /></div>
            ) : use.length ? (
              <div ref={useBoxRef} className="upcoming-box">
                <ul className="ingredient-use-list">
                  {shownUse.map((entry) => (
                    <li key={entry.key} style={{ "--ingredient-color": entry.color }}>
                      <span className="ingredient-use-text">
                        <strong><i className="type-dot" aria-hidden="true" />{entry.name}</strong>
                        <span>In {entry.count} of {formulas.length} {formulas.length === 1 ? "formula" : "formulas"}</span>
                      </span>
                      <span className="ingredient-use-rate">
                        <strong>{percentText(entry.average)}</strong>
                        <span className="feed-bar" aria-hidden="true"><i style={{ width: `${Math.min(entry.average, 100)}%` }} /></span>
                      </span>
                    </li>
                  ))}
                </ul>
                {shownUse.length < use.length && (
                  <p className="more-note">+{formatNumber(use.length - shownUse.length)} more ingredients</p>
                )}
              </div>
            ) : (
              <p className="card-empty-text">Ingredients appear here once formulas are added.</p>
            )}
          </Card>
        </div>
      </div>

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
