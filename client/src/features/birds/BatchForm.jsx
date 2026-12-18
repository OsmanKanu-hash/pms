import { BIRD_TYPES } from "@shared/permissions.js";
import FormButtons from "../../components/FormButtons.jsx";
import { today } from "../../lib/format.js";

export default function BatchForm({ form, onSubmit, isSaving, fieldErrors = {}, onChange = () => {}, onCancel }) {
  const { values, field } = form;
  const change = (name) => (event) => {
    onChange();
    field(name)(event);
  };
  return (
    <form className="form-grid birds-form" onSubmit={onSubmit} noValidate>
      <label>
        Bird type
        <select value={values.birdType} onChange={change("birdType")}>
          {BIRD_TYPES.map((type) => (
            <option key={type}>{type}</option>
          ))}
        </select>
      </label>
      <label>
        Number of birds
        <input id="bird-count" type="number" min="1" step="1" inputMode="numeric" value={values.initialCount} onChange={change("initialCount")} required aria-invalid={Boolean(fieldErrors.initialCount)} aria-describedby={fieldErrors.initialCount ? "bird-count-error" : undefined} />
        {fieldErrors.initialCount && <span className="form-field-error" id="bird-count-error">{fieldErrors.initialCount}</span>}
      </label>
      <label>
        Date of arrival
        <input id="bird-arrival" type="date" max={today()} value={values.arrivalDate} onChange={change("arrivalDate")} required aria-invalid={Boolean(fieldErrors.arrivalDate)} aria-describedby={fieldErrors.arrivalDate ? "bird-arrival-error" : undefined} />
        {fieldErrors.arrivalDate && <span className="form-field-error" id="bird-arrival-error">{fieldErrors.arrivalDate}</span>}
      </label>
      <label>
        Age on arrival (weeks)
        <input id="bird-age" type="number" min="0" step="1" inputMode="numeric" value={values.ageAtArrivalWeeks} onChange={change("ageAtArrivalWeeks")} required aria-invalid={Boolean(fieldErrors.ageAtArrivalWeeks)} aria-describedby={fieldErrors.ageAtArrivalWeeks ? "bird-age-error" : undefined} />
        {fieldErrors.ageAtArrivalWeeks && <span className="form-field-error" id="bird-age-error">{fieldErrors.ageAtArrivalWeeks}</span>}
      </label>
      <FormButtons isEditing={form.isEditing} isSaving={isSaving} addLabel="Register batch" saveLabel="Save batch" onCancel={onCancel ?? form.reset} />
    </form>
  );
}
