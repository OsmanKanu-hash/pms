import FormButtons from "../../components/FormButtons.jsx";
import { batchLabel, formatNumber, today } from "../../lib/format.js";

// layerBatches: the active Layers batches eggs can be recorded against.
export default function EggForm({ form, layerBatches, onSubmit, isSaving }) {
  const { values, field } = form;
  return (
    <form className="compact-form" onSubmit={onSubmit}>
      <label>
        Layer batch
        <select value={values.batchId} onChange={field("batchId")} required>
          <option value="">Choose a batch</option>
          {layerBatches.map((batch) => (
            <option key={batch.id} value={batch.id}>
              {batchLabel(batch)} · {formatNumber(batch.alive)} alive
            </option>
          ))}
        </select>
      </label>
      <label>
        Date
        <input type="date" max={today()} value={values.recordedOn} onChange={field("recordedOn")} required />
      </label>
      <label>
        Eggs produced
        <input type="number" min="0" step="1" value={values.eggs} onChange={field("eggs")} required />
      </label>
      <FormButtons isEditing={form.isEditing} isSaving={isSaving} addLabel="Add eggs" saveLabel="Save eggs" onCancel={form.reset} />
    </form>
  );
}
