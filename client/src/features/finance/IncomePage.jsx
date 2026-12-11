import { CircleDollarSign } from "lucide-react";
import TransactionsPage from "./TransactionsPage.jsx";

export default function IncomePage() {
  return <TransactionsPage kind="income" title="Income Records" icon={CircleDollarSign} typeHeader="Income Type" placeholder="e.g. Egg sales" />;
}
