import FormButtons from "../../components/FormButtons.jsx";
import { today } from "../../lib/format.js";

// noun: "income" or "expenditure", used in the labels.
export default function TransactionForm({ form, noun, placeholder, onSubmit, isSaving }) {
  const { values, field } = form;
  const title = noun[0].toUpperCase() + noun.slice(1);
  return (
    <form className="finance-form" onSubmit={onSubmit}>
      <label>
        Date
        <input type="date" max={today()} value={values.recordedOn} onChange={field("recordedOn")} required />
      </label>
      <label>
        {title} type
        <input value={values.category} onChange={field("category")} placeholder={placeholder} required />
      </label>
      <label>
        Amount in Leones
        <input type="number" min="0.01" step="0.01" value={values.amount} onChange={field("amount")} required />
      </label>
      <FormButtons isEditing={form.isEditing} isSaving={isSaving} addLabel={`Add ${noun}`} saveLabel={`Save ${noun}`} onCancel={form.reset} />
    </form>
  );
}
