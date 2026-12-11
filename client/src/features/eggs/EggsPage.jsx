import { Egg } from "lucide-react";
import { useAuth } from "../../auth/AuthContext.jsx";
import Module from "../../components/Module.jsx";
import Notice from "../../components/Notice.jsx";
import QueryState from "../../components/QueryState.jsx";
import RowActions from "../../components/RowActions.jsx";
import Table from "../../components/Table.jsx";
import { useCrudForm } from "../../hooks/useCrudForm.js";
import { batchLabel, formatNumber, shortDate, today } from "../../lib/format.js";
import { useBatches } from "../birds/useBatches.js";
import EggForm from "./EggForm.jsx";
import { useEggMutations, useEggRecords } from "./useEggRecords.js";

export default function EggsPage() {
  const canEdit = useAuth().canWrite("eggs");
  const batchesQuery = useBatches();
  const eggsQuery = useEggRecords();
  const layerBatches = (batchesQuery.data ?? []).filter((batch) => batch.birdType === "Layers");
  const records = eggsQuery.data ?? [];
  const { save, remove, error, isSaving } = useEggMutations();

  // With a single layer batch there is nothing to choose, so it is preselected.
  const defaultBatchId = layerBatches.length === 1 ? layerBatches[0].id : "";
  const form = useCrudForm(() => ({ batchId: "", recordedOn: today(), eggs: "" }));
  const batchId = form.values.batchId || defaultBatchId;

  async function submit(event) {
    event.preventDefault();
    const saved = await save(form.editingId, { batchId, recordedOn: form.values.recordedOn, eggs: Number(form.values.eggs) });
    if (saved) form.reset();
  }

  function edit(record) {
    form.startEdit(record.id, { batchId: record.batchId, recordedOn: record.recordedOn, eggs: String(record.eggs) });
  }

  async function removeRecord(record) {
    if (form.editingId === record.id) form.reset();
    await remove(record.id);
  }

  return (
    <Module title="Egg Production" icon={Egg}>
      {canEdit && layerBatches.length > 0 && (
        <EggForm form={{ ...form, values: { ...form.values, batchId } }} layerBatches={layerBatches} onSubmit={submit} isSaving={isSaving} />
      )}
      {canEdit && batchesQuery.isSuccess && layerBatches.length === 0 && (
        <Notice tone="warning">Register a Layers batch on the Birds page before recording eggs.</Notice>
      )}
      <Notice tone="error">{error}</Notice>
      <QueryState queries={[batchesQuery, eggsQuery]} />
      <Table
        headers={["Date", "Batch", "Eggs", "Layers that day", "Production"]}
        showActions={canEdit}
        empty="No eggs recorded yet."
        rows={records.map((record) => ({
          key: record.id,
          cells: [
            shortDate(record.recordedOn),
            batchLabel({ birdType: "Layers", arrivalDate: record.batchArrivalDate }),
            formatNumber(record.eggs),
            formatNumber(record.layersAliveOnDate),
            `${record.productionPercent}%`,
          ],
          actions: <RowActions onEdit={() => edit(record)} onDelete={() => removeRecord(record)} />,
        }))}
      />
    </Module>
  );
}
