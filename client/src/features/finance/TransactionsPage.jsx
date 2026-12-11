// The income and expenditure pages are the same screen with a different `kind`.
import { useAuth } from "../../auth/AuthContext.jsx";
import Module from "../../components/Module.jsx";
import Notice from "../../components/Notice.jsx";
import QueryState from "../../components/QueryState.jsx";
import RowActions from "../../components/RowActions.jsx";
import Table from "../../components/Table.jsx";
import { useCrudForm } from "../../hooks/useCrudForm.js";
import { formatLeones, shortDate, today } from "../../lib/format.js";
import TransactionForm from "./TransactionForm.jsx";
import { useTransactionMutations, useTransactions } from "./useTransactions.js";

const emptyRecord = () => ({ recordedOn: today(), category: "", amount: "" });

export default function TransactionsPage({ kind, title, icon, typeHeader, placeholder }) {
  const canEdit = useAuth().canWrite(kind);
  const query = useTransactions(kind);
  const records = query.data ?? [];
  const { save, remove, error, isSaving } = useTransactionMutations();
  const form = useCrudForm(emptyRecord);

  async function submit(event) {
    event.preventDefault();
    const body = { recordedOn: form.values.recordedOn, category: form.values.category, amount: Number(form.values.amount) };
    // The kind is set when a record is created and cannot be changed afterwards.
    const saved = await save(form.editingId, form.editingId ? body : { kind, ...body });
    if (saved) form.reset();
  }

  function edit(record) {
    form.startEdit(record.id, { recordedOn: record.recordedOn, category: record.category, amount: String(record.amount) });
  }

  async function removeRecord(record) {
    if (form.editingId === record.id) form.reset();
    await remove(record.id);
  }

  const total = records.reduce((sum, record) => sum + record.amount, 0);

  return (
    <Module title={title} icon={icon}>
      {canEdit && <TransactionForm form={form} noun={kind} placeholder={placeholder} onSubmit={submit} isSaving={isSaving} />}
      <Notice tone="error">{error}</Notice>
      <QueryState queries={[query]} />
      <Table
        headers={["No.", "Date", typeHeader, "Amount (Leones)"]}
        showActions={canEdit}
        empty={`No ${kind} recorded.`}
        rows={records.map((record, index) => ({
          key: record.id,
          cells: [index + 1, shortDate(record.recordedOn), record.category, formatLeones(record.amount)],
          actions: <RowActions onEdit={() => edit(record)} onDelete={() => removeRecord(record)} />,
        }))}
      />
      {records.length > 0 && (
        <p className="table-total">
          Total {kind}: <strong>{formatLeones(total)}</strong>
        </p>
      )}
    </Module>
  );
}
