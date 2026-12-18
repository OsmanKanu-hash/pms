import { Bird, Plus, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { BIRD_TYPES } from "@shared/permissions.js";
import { useAuth } from "../../auth/AuthContext.jsx";
import Notice from "../../components/Notice.jsx";
import QueryState from "../../components/QueryState.jsx";
import RowActions from "../../components/RowActions.jsx";
import Table from "../../components/Table.jsx";
import { useCrudForm } from "../../hooks/useCrudForm.js";
import { formatNumber, shortDate, today } from "../../lib/format.js";
import BatchForm from "./BatchForm.jsx";
import { useBatchMutations, useBatches } from "./useBatches.js";

const emptyBatch = () => ({ birdType: "Layers", initialCount: "", arrivalDate: today(), ageAtArrivalWeeks: "" });

export default function BirdsPage() {
  const canEdit = useAuth().canWrite("birds");
  const batchesQuery = useBatches();
  const batches = batchesQuery.data ?? [];
  const { save, remove, error, isSaving } = useBatchMutations();
  const form = useCrudForm(emptyBatch);
  const [success, setSuccess] = useState("");
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(() => window.matchMedia("(max-width: 520px)").matches ? 2 : 5);
  const [formOpen, setFormOpen] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});

  useEffect(() => {
    const compact = window.matchMedia("(max-width: 520px)");
    const updatePageSize = () => setPageSize(compact.matches ? 2 : 5);
    compact.addEventListener("change", updatePageSize);
    return () => compact.removeEventListener("change", updatePageSize);
  }, []);

  const filteredBatches = useMemo(() => {
    const query = search.trim().toLowerCase();
    return batches.filter((batch) => {
      const matchesType = !typeFilter || batch.birdType === typeFilter;
      const matchesSearch = !query || [batch.birdType, batch.arrivalDate, batch.initialCount, batch.alive, batch.ageWeeks]
        .some((value) => String(value).toLowerCase().includes(query));
      return matchesType && matchesSearch;
    });
  }, [batches, search, typeFilter]);
  const pageCount = Math.max(1, Math.ceil(filteredBatches.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const visibleBatches = filteredBatches.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const typeTotals = useMemo(() => BIRD_TYPES.map((type) => ({
    type,
    birds: batches.filter((batch) => batch.birdType === type).reduce((total, batch) => total + Number(batch.initialCount || 0), 0),
  })), [batches]);
  const largestTypeTotal = Math.max(1, ...typeTotals.map(({ birds }) => birds));
  const birdStats = useMemo(() => batches.reduce((totals, batch) => {
    const registered = Number(batch.initialCount || 0);
    const alive = Number(batch.alive || 0);
    totals.registered += registered;
    totals.deaths += Number(batch.deaths ?? Math.max(0, registered - alive));
    totals.available += alive;
    if (batch.birdType === "Layers") totals.layersPresent += alive;
    return totals;
  }, { registered: 0, deaths: 0, available: 0, layersPresent: 0 }), [batches]);

  function updateFilter(setter, value) {
    setter(value);
    setPage(1);
  }

  async function submit(event) {
    event.preventDefault();
    setSuccess("");
    const errors = {};
    if (!form.values.initialCount || Number(form.values.initialCount) < 1 || !Number.isInteger(Number(form.values.initialCount))) {
      errors.initialCount = "Enter a whole number of at least 1 bird.";
    }
    if (!form.values.arrivalDate || form.values.arrivalDate > today()) {
      errors.arrivalDate = "Choose today or an earlier arrival date.";
    }
    if (form.values.ageAtArrivalWeeks === "" || Number(form.values.ageAtArrivalWeeks) < 0 || !Number.isInteger(Number(form.values.ageAtArrivalWeeks))) {
      errors.ageAtArrivalWeeks = "Enter a whole number of weeks, starting at 0.";
    }
    setFieldErrors(errors);
    if (Object.keys(errors).length) return;

    const saved = await save(form.editingId, {
      birdType: form.values.birdType,
      initialCount: Number(form.values.initialCount),
      arrivalDate: form.values.arrivalDate,
      ageAtArrivalWeeks: Number(form.values.ageAtArrivalWeeks),
    });
    if (saved) {
      setSuccess(form.isEditing ? "Batch details saved." : "Bird batch registered successfully.");
      form.reset();
      setFieldErrors({});
      setFormOpen(false);
    }
  }

  function edit(batch) {
    setSuccess("");
    setFieldErrors({});
    form.startEdit(batch.id, {
      birdType: batch.birdType,
      initialCount: String(batch.initialCount),
      arrivalDate: batch.arrivalDate,
      ageAtArrivalWeeks: String(batch.ageAtArrivalWeeks),
    });
    setFormOpen(true);
  }

  async function removeBatch(batch) {
    if (form.editingId === batch.id) form.reset();
    await remove(batch.id);
  }

  return (
    <section className="module birds-page">
      <header className="birds-page-header">
        <div className="birds-page-tools">
          <div className="birds-filters">
            <label className="birds-search">
              <span>Search batches</span>
              <input type="search" value={search} onChange={(event) => updateFilter(setSearch, event.target.value)} placeholder="Search batches" />
            </label>
            <label className="birds-type-filter">
              <span>Bird type</span>
              <select value={typeFilter} onChange={(event) => updateFilter(setTypeFilter, event.target.value)}>
                <option value="">All types</option>
                {BIRD_TYPES.map((type) => <option key={type} value={type}>{type}</option>)}
              </select>
            </label>
          </div>
          {canEdit && <button className="primary-button" type="button" onClick={() => { setSuccess(""); setFormOpen(true); }}><Plus size={18} aria-hidden="true" />Record new birds</button>}
        </div>
      </header>
      <section className="birds-summary" aria-label="Farm bird summary">
        <article><span>Birds registered</span><strong>{formatNumber(birdStats.registered)}</strong><small>Total across registered batches</small></article>
        <article className="warning"><span>Deaths recorded</span><strong>{formatNumber(birdStats.deaths)}</strong><small>Recorded batch losses</small></article>
        <article className="highlight"><span>Birds available</span><strong>{formatNumber(birdStats.available)}</strong><small>Alive across all batches</small></article>
        <article className="info"><span>Layers present</span><strong>{formatNumber(birdStats.layersPresent)}</strong><small>Living layer birds</small></article>
      </section>
      <Notice tone="success">{success}</Notice>
      <Notice tone="error">{error}</Notice>
      <QueryState queries={[batchesQuery]} />
      <div className="birds-list">
        <section className="birds-records" aria-label="Registered bird batches">
        <Table
          headers={["Type", "Registered", "Alive now", "Arrival", "Age now"]}
          numericColumns={[1, 2, 4]}
          showActions={canEdit}
          empty={search || typeFilter ? (
            <div className="empty-state">
              <Bird size={25} aria-hidden="true" />
              <strong>No matching batches</strong>
              <p>Try a different search or bird type.</p>
            </div>
          ) : (
            <div className="empty-state">
              <Bird size={25} aria-hidden="true" />
              <strong>No batches registered yet</strong>
              <p>Register your first arrival using the form above.</p>
            </div>
          )}
          rows={visibleBatches.map((batch) => ({
            key: batch.id,
            cells: [<span className="birds-type-pill" key="type">{batch.birdType}</span>, formatNumber(batch.initialCount), formatNumber(batch.alive), shortDate(batch.arrivalDate), `${batch.ageWeeks} weeks`],
            actions: (
              <RowActions
                onEdit={() => edit(batch)}
                onDelete={() => removeBatch(batch)}
                confirmTitle="Remove this batch?"
                confirmMessage="A batch that has egg or mortality records is archived instead of deleted, so its history is kept."
                confirmLabel="Remove"
              />
            ),
          }))}
        />
        {filteredBatches.length > 0 && <nav className="birds-pagination" aria-label="Bird batch pages">
          <span>Showing {((currentPage - 1) * pageSize) + 1} to {Math.min(currentPage * pageSize, filteredBatches.length)} of {filteredBatches.length}</span>
          <div>
            <button type="button" className="secondary-button" onClick={() => setPage((current) => Math.max(1, current - 1))} disabled={currentPage === 1}>Previous</button>
            <span aria-current="page">Page {currentPage} of {pageCount}</span>
            <button type="button" className="secondary-button" onClick={() => setPage((current) => Math.min(pageCount, current + 1))} disabled={currentPage === pageCount}>Next</button>
          </div>
        </nav>}
        </section>
        <aside className="birds-overview" aria-label="Bird batch tools and breakdown">
          <section className="birds-quick-actions" aria-labelledby="birds-actions-title">
            <span className="eyebrow">QUICK ACTIONS</span>
            <h3 id="birds-actions-title">Batch tools</h3>
            {canEdit && <button className="birds-quick-button" type="button" onClick={() => { setSuccess(""); form.reset(); setFormOpen(true); }}><Plus size={16} aria-hidden="true" />Record new birds</button>}
            <button className="birds-quick-button secondary" type="button" onClick={() => { setSearch(""); setTypeFilter(""); setPage(1); }}>Clear search and filters</button>
          </section>
          <section className="birds-type-distribution" aria-labelledby="birds-type-title">
            <span className="eyebrow">BATCH BREAKDOWN</span>
            <h3 id="birds-type-title">Birds by type</h3>
            {typeTotals.map(({ type, birds }) => <div className="birds-type-row" key={type}>
              <div><span>{type}</span><strong>{formatNumber(birds)}</strong></div>
              <div className="birds-type-track" aria-label={`${type}: ${formatNumber(birds)} birds`}><span style={{ width: `${(birds / largestTypeTotal) * 100}%` }} /></div>
            </div>)}
          </section>
        </aside>
      </div>
      {formOpen && <div className="dialog-backdrop birds-dialog-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget && !isSaving) { form.reset(); setFormOpen(false); setFieldErrors({}); } }}>
        <section className="dialog birds-dialog" role="dialog" aria-modal="true" aria-labelledby="birds-register-title">
          <header className="birds-dialog-heading"><div><span className="eyebrow">NEW ARRIVAL</span><h3 id="birds-register-title">{form.isEditing ? "Edit bird batch" : "Record new birds"}</h3><p>Add the arrival details for this flock.</p></div><button type="button" className="icon-button" aria-label="Close form" disabled={isSaving} onClick={() => { form.reset(); setFormOpen(false); setFieldErrors({}); }}><X size={18} /></button></header>
          <BatchForm form={form} onSubmit={submit} isSaving={isSaving} fieldErrors={fieldErrors} onChange={() => { setSuccess(""); setFieldErrors({}); }} onCancel={() => { form.reset(); setFormOpen(false); setFieldErrors({}); }} />
        </section>
      </div>}
    </section>
  );
}
