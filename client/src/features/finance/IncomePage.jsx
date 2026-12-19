import TransactionsPage from "./TransactionsPage.jsx";

const labels = {
  kind: "income",
  title: "Income",
  noun: "income",
  typeLabel: "Income type",
  placeholder: "e.g. Egg sales",
  recordAction: "Record income",
  barColor: "var(--brand-500)",
};

export default function IncomePage() {
  return <TransactionsPage labels={labels} />;
}
