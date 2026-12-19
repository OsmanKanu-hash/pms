import TransactionsPage from "./TransactionsPage.jsx";

const labels = {
  kind: "expenditure",
  title: "Expense",
  noun: "expense",
  typeLabel: "Expense type",
  placeholder: "e.g. Feed purchase",
  recordAction: "Record expense",
  barColor: "var(--amber-500)",
};

export default function ExpenditurePage() {
  return <TransactionsPage labels={labels} />;
}
