// Add / edit form for a day's egg collection, shown in the Eggs page dialog.
// editor comes from useRecordDialog; layerBatches are the batches eggs can be recorded against.
import { EARLIEST_DATE } from "@shared/validation.js";
import Field from "../../components/Field.jsx";
import FormActions from "../../components/FormActions.jsx";
import Notice from "../../components/Notice.jsx";
import Select from "../../components/Select.jsx";
import { batchLabel, formatNumber, today } from "../../lib/format.js";

export default function EggForm({ editor, layerBatches }) {
  const { values, field, fieldErrors: errors } = editor;
  const selected = layerBatches.find((batch) => batch.id === values.batchId);
  // An edited record can belong to a batch that is no longer active.
  const missingBatch = values.batchId && !selected;

  return (
    <form onSubmit={editor.submit} noValidate>
      <Notice tone="error">{editor.formError}</Notice>
      <div className="form-fields">
        <Field label="Layer batch" error={errors.batchId} hint={selected && `${formatNumber(selected.alive)} layers alive in this batch.`} full>
          <Select
            label="Layer batch"
            value={values.batchId}
            onChange={field("batchId")}
            options={[
              { value: "", label: "Choose a batch" },
              ...(missingBatch ? [{ value: values.batchId, label: values.batchLabel ?? "Current batch" }] : []),
              ...layerBatches.map((batch) => ({ value: batch.id, label: batchLabel(batch) })),
            ]}
          />
        </Field>
        <Field label="Date collected" error={errors.recordedOn}>
          <input type="date" min={EARLIEST_DATE} max={today()} value={values.recordedOn} onChange={field("recordedOn")} />
        </Field>
        <Field label="Eggs collected" error={errors.eggs}>
          <input type="number" min="0" step="1" inputMode="numeric" placeholder="e.g. 420" value={values.eggs} onChange={field("eggs")} />
        </Field>
      </div>
      <FormActions onCancel={editor.close} isSaving={editor.isSaving} submitLabel={editor.isEditing ? "Save changes" : "Record eggs"} />
    </form>
  );
}
