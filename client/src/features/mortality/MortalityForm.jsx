// Add / edit form for a mortality record, shown in the Mortality page dialog.
// editor comes from useRecordDialog. knownCauses are causes already recorded,
// offered as suggestions so the same cause is written the same way each time.
import { EARLIEST_DATE } from "@shared/validation.js";
import Field from "../../components/Field.jsx";
import FormActions from "../../components/FormActions.jsx";
import Notice from "../../components/Notice.jsx";
import Select from "../../components/Select.jsx";
import { batchLabel, formatNumber, today } from "../../lib/format.js";

export default function MortalityForm({ editor, batches, knownCauses }) {
  const { values, field, fieldErrors: errors } = editor;
  const selected = batches.find((batch) => batch.id === values.batchId);
  // An edited record can belong to a batch that is no longer active.
  const missingBatch = values.batchId && !selected;

  return (
    <form onSubmit={editor.submit} noValidate>
      <Notice tone="error">{editor.formError}</Notice>
      <div className="form-fields">
        <Field label="Batch" error={errors.batchId} hint={selected && `${formatNumber(selected.alive)} birds alive in this batch.`} full>
          <Select
            label="Batch"
            value={values.batchId}
            onChange={field("batchId")}
            options={[
              { value: "", label: "Choose a batch" },
              ...(missingBatch ? [{ value: values.batchId, label: values.batchLabel ?? "Current batch" }] : []),
              ...batches.map((batch) => ({ value: batch.id, label: batchLabel(batch) })),
            ]}
          />
        </Field>
        <Field label="Date" error={errors.recordedOn}>
          <input type="date" min={EARLIEST_DATE} max={today()} value={values.recordedOn} onChange={field("recordedOn")} />
        </Field>
        <Field label="Dead birds" error={errors.deaths}>
          <input type="number" min="1" step="1" inputMode="numeric" placeholder="e.g. 3" value={values.deaths} onChange={field("deaths")} />
        </Field>
        <Field label="Cause of death" error={errors.cause} hint="Pick a cause used before, or type a new one." full>
          <input list="known-causes" maxLength={200} placeholder="e.g. Heat stress" value={values.cause} onChange={field("cause")} />
        </Field>
        <datalist id="known-causes">
          {knownCauses.map((cause) => <option key={cause} value={cause} />)}
        </datalist>
      </div>
      <FormActions onCancel={editor.close} isSaving={editor.isSaving} submitLabel={editor.isEditing ? "Save changes" : "Record deaths"} />
    </form>
  );
}
