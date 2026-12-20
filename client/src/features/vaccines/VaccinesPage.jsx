// Vaccines: farm-wide totals, the chosen batch's checklist (tick a vaccine off
// when it is given) and every batch's status at a glance. Same layout as the
// Birds page, without a dialog: ticking a box is the whole action.
import { CalendarClock, CalendarCheck, ShieldCheck, Syringe, TriangleAlert } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../auth/AuthContext.jsx";
import Badge from "../../components/Badge.jsx";
import Card from "../../components/Card.jsx";
import EmptyState from "../../components/EmptyState.jsx";
import Notice from "../../components/Notice.jsx";
import Select from "../../components/Select.jsx";
import StatCard from "../../components/StatCard.jsx";
import { useToast } from "../../components/Toast.jsx";
import { batchLabel, formatNumber, percentOf, today } from "../../lib/format.js";
import BatchCell from "../birds/BatchCell.jsx";
import { useBatches } from "../birds/useBatches.js";
import ScheduleItem from "./ScheduleItem.jsx";
import { summarise } from "./schedule.js";
import { useAllVaccinations, useVaccinationToggle, useVaccinations } from "./useVaccinations.js";

// How a batch's progress reads in the overview: the most urgent thing first.
function batchStatus(summary) {
  if (!summary) return null;
  if (summary.overdue) return { tone: "danger", label: `${summary.overdue} overdue` };
  if (summary.dueSoon) return { tone: "warning", label: `${summary.dueSoon} due this week` };
  if (summary.total && summary.given === summary.total) return { tone: "success", label: "All given" };
  return { tone: "success", label: "Up to date" };
}

// The overview lists batches needing attention first; otherwise newest first.
const urgency = (summary) => (!summary ? 2 : summary.overdue ? 0 : summary.dueSoon ? 1 : 2);

function ProgressBar({ value, total, label }) {
  return (
    <span className="progress" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={total} aria-valuenow={value}>
      <span className="progress-fill" style={{ width: `${total ? (value / total) * 100 : 0}%` }} />
    </span>
  );
}

export default function VaccinesPage() {
  const auth = useAuth();
  const canEdit = auth.canWrite("vaccines");
  const toast = useToast();
  const checklistRef = useRef(null);
  const todayKey = today();

  const batchesQuery = useBatches();
  const batches = useMemo(() => batchesQuery.data ?? [], [batchesQuery.data]);
  const farm = useAllVaccinations(batches);

  // Each batch has its own checklist. The newest batch is shown first.
  const [chosenBatchId, setChosenBatchId] = useState("");
  const batch = batches.find((item) => item.id === chosenBatchId) ?? batches[0];
  const scheduleQuery = useVaccinations(batch?.id);
  const schedule = scheduleQuery.data ?? [];
  const { setCompleted, error, isSaving } = useVaccinationToggle(batch?.id);
  const current = summarise(schedule);

  const summaries = useMemo(
    () => Object.fromEntries(batches.map((item) => [item.id, farm.schedules[item.id] && summarise(farm.schedules[item.id])])),
    [batches, farm.schedules],
  );
  const totals = useMemo(() => {
    const loaded = Object.values(summaries).filter(Boolean);
    const sum = (key) => loaded.reduce((total, summary) => total + summary[key], 0);
    return {
      overdue: sum("overdue"),
      overdueBatches: loaded.filter((summary) => summary.overdue).length,
      dueSoon: sum("dueSoon"),
      given: sum("given"),
      total: sum("total"),
      upToDate: loaded.filter((summary) => !summary.overdue).length,
    };
  }, [summaries]);

  const overviewBatches = useMemo(
    () => [...batches].sort((left, right) => urgency(summaries[left.id]) - urgency(summaries[right.id])),
    [batches, summaries],
  );

  const statsLoading = batchesQuery.isLoading || farm.isLoading;
  const checklistLoading = batchesQuery.isLoading || scheduleQuery.isLoading;

  const toggle = async (item) => {
    const completed = !item.completed;
    if (await setCompleted(item.vaccineId, completed)) {
      toast.success(completed ? `${item.name} marked as given.` : `${item.name} marked as not given.`);
    }
  };

  const chooseBatch = (id) => {
    setChosenBatchId(id);
    // On narrow screens the overview sits below the checklist: bring the checklist back into view.
    const card = checklistRef.current;
    if (card && card.getBoundingClientRect().top < 0) card.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  if (batchesQuery.isSuccess && batches.length === 0) {
    return (
      <div className="page-stack">
        <Card>
          <EmptyState
            icon={Syringe}
            title="No batches yet"
            description="Each batch gets its own vaccination schedule as soon as it is registered."
            action={auth.canWrite("birds") && <Link className="primary-button" to="/birds">Go to Birds</Link>}
          />
        </Card>
      </div>
    );
  }

  return (
    <div className="page-stack">
      {(batchesQuery.error || farm.error) && <Notice tone="error">{(batchesQuery.error ?? farm.error).message}</Notice>}

      <section className="stat-grid" aria-label="Vaccination totals">
        <StatCard
          label="Overdue" icon={TriangleAlert} tone="danger" loading={statsLoading}
          value={formatNumber(totals.overdue)}
          hint={totals.overdue ? `In ${totals.overdueBatches} ${totals.overdueBatches === 1 ? "batch" : "batches"}` : "Nothing overdue"}
        />
        <StatCard
          label="Due this week" icon={CalendarClock} tone="warning" loading={statsLoading}
          value={formatNumber(totals.dueSoon)}
          hint="Across all batches"
        />
        <StatCard
          label="Doses given" icon={ShieldCheck} tone="brand" loading={statsLoading}
          value={`${percentOf(totals.given, totals.total)}%`}
          hint={`${formatNumber(totals.given)} of ${formatNumber(totals.total)} on the schedules`}
        />
        <StatCard
          label="Batches up to date" icon={CalendarCheck} tone="info" loading={statsLoading}
          value={`${totals.upToDate} of ${batches.length}`}
          hint="With nothing overdue"
        />
      </section>

      <div className="split-layout">
        <section className="card card-flush" ref={checklistRef} aria-label="Vaccination checklist">
          <div className="data-toolbar">
            <div className="toolbar-select">
              <Select
                label="Batch"
                value={batch?.id ?? ""}
                onChange={(event) => setChosenBatchId(event.target.value)}
                disabled={!batch}
                placeholder="No batches yet"
                options={batches.map((item) => ({ value: item.id, label: `${batchLabel(item)} · ${item.ageWeeks} weeks old` }))}
              />
            </div>
            {!checklistLoading && current.total > 0 && (
              <div className="data-toolbar-end checklist-progress">
                <span className="toolbar-summary"><strong>{current.given} of {current.total}</strong> given</span>
                <ProgressBar value={current.given} total={current.total} label={`Vaccines given for ${batch ? batchLabel(batch) : "this batch"}`} />
              </div>
            )}
          </div>

          <Notice tone="error">{error}</Notice>
          {scheduleQuery.error && <Notice tone="error">{scheduleQuery.error.message}</Notice>}

          {checklistLoading ? (
            <div className="skeleton-stack checklist-skeleton" aria-hidden="true">
              {Array.from({ length: 5 }, (_, index) => <span key={index} className="loading-skeleton" />)}
            </div>
          ) : schedule.length ? (
            <ol className="vaccine-list" aria-busy={isSaving} aria-label={`Vaccines for ${batchLabel(batch)}`}>
              {schedule.map((item) => (
                <ScheduleItem
                  key={item.vaccineId}
                  item={item}
                  batch={batch}
                  todayKey={todayKey}
                  canEdit={canEdit}
                  disabled={isSaving}
                  onToggle={() => toggle(item)}
                />
              ))}
            </ol>
          ) : (
            <EmptyState icon={Syringe} title="No vaccines scheduled" description={`There is no vaccination schedule for ${batch?.birdType ?? "this bird type"} yet.`} />
          )}
        </section>

        <Card title="All batches" description="Those needing attention are listed first. Choose one to see its checklist.">
          {statsLoading ? (
            <div className="skeleton-stack" aria-hidden="true">
              <span className="loading-skeleton" /><span className="loading-skeleton" /><span className="loading-skeleton" />
            </div>
          ) : (
            <ul className="batch-status-list">
              {overviewBatches.map((item) => {
                const summary = summaries[item.id];
                const status = batchStatus(summary);
                const selected = item.id === batch?.id;
                return (
                  <li key={item.id}>
                    <button type="button" className="batch-status" aria-pressed={selected} onClick={() => chooseBatch(item.id)}>
                      <BatchCell batch={item} />
                      {summary && (
                        <span className="batch-status-progress">
                          <ProgressBar value={summary.given} total={summary.total} label={`Vaccines given for ${batchLabel(item)}`} />
                          <span>{summary.given}/{summary.total}</span>
                          {status && <Badge tone={status.tone}>{status.label}</Badge>}
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
