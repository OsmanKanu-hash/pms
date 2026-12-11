import { BIRD_TYPES } from "@shared/permissions.js";
import FormButtons from "../../components/FormButtons.jsx";
import { today } from "../../lib/format.js";

export default function BatchForm({ form, onSubmit, isSaving }) {
  const { values, field } = form;
  return (
    <form className="form-grid" onSubmit={onSubmit}>
      <label>
        Bird type
        <select value={values.birdType} onChange={field("birdType")}>
          {BIRD_TYPES.map((type) => (
            <option key={type}>{type}</option>
          ))}
        </select>
      </label>
      <label>
        Number of birds
        <input type="number" min="1" step="1" value={values.initialCount} onChange={field("initialCount")} required />
      </label>
      <label>
        Date of arrival
        <input type="date" max={today()} value={values.arrivalDate} onChange={field("arrivalDate")} required />
      </label>
      <label>
        Age on arrival (weeks)
        <input type="number" min="0" step="1" value={values.ageAtArrivalWeeks} onChange={field("ageAtArrivalWeeks")} required />
      </label>
      <FormButtons isEditing={form.isEditing} isSaving={isSaving} addLabel="Register batch" saveLabel="Save batch" onCancel={form.reset} />
    </form>
  );
}
