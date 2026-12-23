// Add / edit form for a bird batch, shown in the Birds page dialog.
// editor comes from useRecordDialog.
import { BIRD_TYPES } from "@shared/permissions.js";
import { EARLIEST_DATE } from "@shared/validation.js";
import Field from "../../components/Field.jsx";
import FormActions from "../../components/FormActions.jsx";
import Notice from "../../components/Notice.jsx";
import Select from "../../components/Select.jsx";
import { today } from "../../lib/format.js";

export default function BatchForm({ editor }) {
  const { values, field, fieldErrors: errors } = editor;
  return (
    <form onSubmit={editor.submit} noValidate>
      <Notice tone="error">{editor.formError}</Notice>
      <div className="form-fields">
        <Field label="Bird type" error={errors.birdType}>
          <Select label="Bird type" value={values.birdType} onChange={field("birdType")} options={BIRD_TYPES.map((type) => ({ value: type, label: type }))} />
        </Field>
        <Field label="Number of birds" error={errors.initialCount}>
          <input type="number" min="1" step="1" inputMode="numeric" placeholder="e.g. 500" value={values.initialCount} onChange={field("initialCount")} />
        </Field>
        <Field label="Date of arrival" error={errors.arrivalDate}>
          <input type="date" min={EARLIEST_DATE} max={today()} value={values.arrivalDate} onChange={field("arrivalDate")} />
        </Field>
        <Field label="Age on arrival (weeks)" error={errors.ageAtArrivalWeeks} hint="Use 0 for day-old chicks.">
          <input type="number" min="0" step="1" inputMode="numeric" placeholder="0" value={values.ageAtArrivalWeeks} onChange={field("ageAtArrivalWeeks")} />
        </Field>
      </div>
      <FormActions onCancel={editor.close} isSaving={editor.isSaving} submitLabel={editor.isEditing ? "Save changes" : "Register batch"} />
    </form>
  );
}
