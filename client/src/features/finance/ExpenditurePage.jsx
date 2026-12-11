import { ReceiptText } from "lucide-react";
import TransactionsPage from "./TransactionsPage.jsx";

export default function ExpenditurePage() {
  return (
    <TransactionsPage kind="expenditure" title="Expenditure Records" icon={ReceiptText} typeHeader="Expenditure Type" placeholder="e.g. Feed purchase" />
  );
}
