import { Skull } from "lucide-react";
import { useAuth } from "../../auth/AuthContext.jsx";
import Module from "../../components/Module.jsx";
import Notice from "../../components/Notice.jsx";
import QueryState from "../../components/QueryState.jsx";
import RowActions from "../../components/RowActions.jsx";
import Table from "../../components/Table.jsx";
import { useCrudForm } from "../../hooks/useCrudForm.js";
import { batchLabel, formatNumber, shortDate, today } from "../../lib/format.js";
import { useBatches, useFarmSummary } from "../birds/useBatches.js";
import MortalityForm from "./MortalityForm.jsx";
import TypeSummary from "./TypeSummary.jsx";
import { useMortality, useMortalityMutations } from "./useMortality.js";

const emptyRecord = () => ({ batchId: "", recordedOn: today(), deaths: "", cause: "" });

export default function MortalityPage() {
  const canEdit = useAuth().canWrite("mortality");
  const batchesQuery = useBatches();
  const mortalityQuery = useMortality();
  const byType = useFarmSummary().data?.byType ?? {};
  const batches = batchesQuery.data ?? [];
  const records = mortalityQuery.data ?? [];
  const { save, remove, error, isSaving } = useMortalityMutations();
  const form = useCrudForm(emptyRecord);

  async function submit(event) {
    event.preventDefault();
    const saved = await save(form.editingId, {
      batchId: form.values.batchId,
      recordedOn: form.values.recordedOn,
      deaths: Number(form.values.deaths),
      cause: form.values.cause,
    });
    if (saved) form.reset();
  }

  function edit(record) {
    form.startEdit(record.id, {
      batchId: record.batchId,
      recordedOn: record.recordedOn,
      deaths: String(record.deaths),
      cause: record.cause,
    });
  }

  async function removeRecord(record) {
    if (form.editingId === record.id) form.reset();
    await remove(record.id);
  }

  return (
    <Module title="Mortality Management" icon={Skull}>
      <TypeSummary byType={byType} />
      {canEdit && batches.length > 0 && <MortalityForm form={form} batches={batches} onSubmit={submit} isSaving={isSaving} />}
      {canEdit && batchesQuery.isSuccess && batches.length === 0 && (
        <Notice tone="warning">Register a batch on the Birds page before recording mortality.</Notice>
      )}
      <Notice tone="error">{error}</Notice>
      <QueryState queries={[batchesQuery, mortalityQuery]} />
      <Table
        headers={["Date", "Batch", "Deaths", "Cause"]}
        showActions={canEdit}
        empty="No mortality recorded."
        rows={records.map((record) => ({
          key: record.id,
          cells: [shortDate(record.recordedOn), batchLabel(record), formatNumber(record.deaths), record.cause],
          actions: <RowActions onEdit={() => edit(record)} onDelete={() => removeRecord(record)} />,
        }))}
      />
    </Module>
  );
}
