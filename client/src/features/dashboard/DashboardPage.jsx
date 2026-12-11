import QueryState from "../../components/QueryState.jsx";
import GlanceCard from "./GlanceCard.jsx";
import HeroCard from "./HeroCard.jsx";
import QuickActions from "./QuickActions.jsx";
import { useDashboard } from "./useDashboard.js";

export default function DashboardPage() {
  const query = useDashboard();

  return (
    <section className="dashboard-grid">
      <HeroCard />
      <QueryState queries={[query]} />
      <QuickActions />
      {query.data && <GlanceCard {...query.data} />}
    </section>
  );
}
