import { Bird } from "lucide-react";
import { useAuth } from "../../auth/AuthContext.jsx";
import Module from "../../components/Module.jsx";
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

  async function submit(event) {
    event.preventDefault();
    const saved = await save(form.editingId, {
      birdType: form.values.birdType,
      initialCount: Number(form.values.initialCount),
      arrivalDate: form.values.arrivalDate,
      ageAtArrivalWeeks: Number(form.values.ageAtArrivalWeeks),
    });
    if (saved) form.reset();
  }

  function edit(batch) {
    form.startEdit(batch.id, {
      birdType: batch.birdType,
      initialCount: String(batch.initialCount),
      arrivalDate: batch.arrivalDate,
      ageAtArrivalWeeks: String(batch.ageAtArrivalWeeks),
    });
  }

  async function removeBatch(batch) {
    if (form.editingId === batch.id) form.reset();
    await remove(batch.id);
  }

  return (
    <Module title="Bird Registration" icon={Bird}>
      {canEdit && <BatchForm form={form} onSubmit={submit} isSaving={isSaving} />}
      <Notice tone="error">{error}</Notice>
      <QueryState queries={[batchesQuery]} />
      <Table
        headers={["Type", "Registered", "Alive now", "Arrival", "Age now"]}
        showActions={canEdit}
        empty="No bird batches registered yet."
        rows={batches.map((batch) => ({
          key: batch.id,
          cells: [batch.birdType, formatNumber(batch.initialCount), formatNumber(batch.alive), shortDate(batch.arrivalDate), `${batch.ageWeeks} weeks`],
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
    </Module>
  );
}
