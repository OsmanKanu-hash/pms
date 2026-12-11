import { CalendarCheck, CircleDollarSign, Egg, ShieldCheck, Wheat } from "lucide-react";
import { formatKg, formatLeones, formatNumber, shortDate } from "../../lib/format.js";

// The dashboard response from the server. finance is null for roles that may not see money.
export default function GlanceCard({ latestEggDay, feed, vaccinations, finance }) {
  return (
    <div className="dashboard-card glance-card">
      <div className="card-title-row">
        <div>
          <span className="eyebrow">DAILY SNAPSHOT</span>
          <h2>Today at a glance</h2>
        </div>
        <span className="card-icon">
          <CalendarCheck size={18} />
        </span>
      </div>
      <div className="glance-list">
        <p>
          <span className="glance-icon egg-icon"><Egg size={17} /></span>
          <span>
            Latest egg entry
            <small>{latestEggDay ? `${shortDate(latestEggDay.date)} · ${latestEggDay.percent}% production` : "No eggs recorded yet"}</small>
          </span>
          <strong>{formatNumber(latestEggDay?.eggs)} eggs</strong>
        </p>
        <p>
          <span className="glance-icon feed-icon"><Wheat size={17} /></span>
          <span>
            Daily feed estimate
            <small>Calculated for {formatNumber(feed.birds)} birds</small>
          </span>
          <strong>{formatKg(feed.total)}</strong>
        </p>
        <p>
          <span className="glance-icon vaccine-icon"><ShieldCheck size={17} /></span>
          <span>
            Vaccines completed
            <small>Across active batches</small>
          </span>
          <strong>
            {formatNumber(vaccinations.completed)} of {formatNumber(vaccinations.total)}
          </strong>
        </p>
        {finance && (
          <>
            <p>
              <span className="glance-icon money-icon"><CircleDollarSign size={17} /></span>
              <span>
                Income and expenditure
                <small>Spent {formatLeones(finance.totalExpenditure)}</small>
              </span>
              <strong>{formatLeones(finance.totalIncome)}</strong>
            </p>
            <p>
              <span className={`glance-icon ${finance.netProfit < 0 ? "loss-icon" : "money-icon"}`}><CircleDollarSign size={17} /></span>
              <span>
                {finance.netProfit < 0 ? "Net loss" : "Net profit"}
                <small>Income minus expenditure</small>
              </span>
              <strong>{formatLeones(Math.abs(finance.netProfit))}</strong>
            </p>
          </>
        )}
      </div>
    </div>
  );
}
