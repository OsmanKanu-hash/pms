import FormButtons from "../../components/FormButtons.jsx";
import { batchLabel, formatNumber, today } from "../../lib/format.js";

export default function MortalityForm({ form, batches, onSubmit, isSaving }) {
  const { values, field } = form;
  return (
    <form className="compact-form" onSubmit={onSubmit}>
      <label>
        Batch
        <select value={values.batchId} onChange={field("batchId")} required>
          <option value="">Choose a batch</option>
          {batches.map((batch) => (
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
        Dead birds
        <input type="number" min="1" step="1" value={values.deaths} onChange={field("deaths")} required />
      </label>
      <label className="wide">
        Cause of death
        <input value={values.cause} onChange={field("cause")} placeholder="e.g. Heat stress" required />
      </label>
      <FormButtons isEditing={form.isEditing} isSaving={isSaving} addLabel="Record mortality" saveLabel="Save record" onCancel={form.reset} />
    </form>
  );
}
