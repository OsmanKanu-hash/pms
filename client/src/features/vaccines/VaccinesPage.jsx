// Vaccines: farm-wide totals, the chosen batch's checklist as a table (tick a
// vaccine off when it is given; search, filter by status, pages), every
// batch's status at a glance and the next vaccines due across the farm. Same
// layout as the Birds page, without a form: ticking a box is the whole action,
// with a warning first when the vaccine is not due within a week. On a large enough window the page fills it exactly, and the
// checklist shows the vaccines that fit and pages through the rest.
import { CalendarCheck, CalendarClock, CircleCheck, Circle, ClipboardList, Layers, ShieldCheck, Syringe, TriangleAlert } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../auth/AuthContext.jsx";
import Badge from "../../components/Badge.jsx";
import Card from "../../components/Card.jsx";
import CardHeading from "../../components/CardHeading.jsx";
import ConfirmDialog from "../../components/ConfirmDialog.jsx";
import EmptyState from "../../components/EmptyState.jsx";
import HeadlineCard from "../../components/HeadlineCard.jsx";
import ListToolbar from "../../components/ListToolbar.jsx";
import Notice from "../../components/Notice.jsx";
import Pagination from "../../components/Pagination.jsx";
import Select from "../../components/Select.jsx";
import Table from "../../components/Table.jsx";
import { useToast } from "../../components/Toast.jsx";
import { useFitToWindow, useItemsThatFit } from "../../hooks/useFitToWindow.js";
import { useListControls } from "../../hooks/useListControls.js";
import { batchLabel, daysBetween, formatNumber, percentOf, shortDate, today } from "../../lib/format.js";
import { colorForBirdType } from "../birds/birdTypes.js";
import { useBatches } from "../birds/useBatches.js";
import { STATUS, dueDateFor, dueText, summarise } from "./schedule.js";
import { useAllVaccinations, useVaccinationToggle, useVaccinations } from "./useVaccinations.js";

const DEFAULT_PAGE_SIZE = 10;
const BATCH_ROW_HEIGHT = 56; // a row in "All batches" and the gap after it
const NEXT_ROW_HEIGHT = 70; // a row in "Next up" and the gap after it
const MORE_LINK_HEIGHT = 32;
const STATUS_FILTERS = ["overdue", "due", "upcoming", "done"].map((value) => ({ value, label: STATUS[value].label }));

// How a batch's progress reads in the overview: the most urgent thing first,
// with the tone of its colour bar (good, fair or low).
function batchStatus(summary) {
  if (!summary) return null;
  if (summary.overdue) return { bar: "low", label: `${summary.overdue} overdue` };
  if (summary.dueSoon) return { bar: "fair", label: `${summary.dueSoon} due this week` };
  if (summary.total && summary.given === summary.total) return { bar: "good", label: "All given" };
  return { bar: "good", label: "Up to date" };
}

// The overview lists batches needing attention first; otherwise newest first.
const urgency = (summary) => (!summary ? 2 : summary.overdue ? 0 : summary.dueSoon ? 1 : 2);

// "2027-01-04" -> "Jan", for the date tiles.
const monthName = (dateKey) => new Date(Number(dateKey.slice(0, 4)), Number(dateKey.slice(5, 7)) - 1, 1).toLocaleDateString(undefined, { month: "short" });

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
  const schedule = useMemo(() => scheduleQuery.data ?? [], [scheduleQuery.data]);
  const { setCompleted, error, isSaving } = useVaccinationToggle(batch?.id);
  const current = summarise(schedule);

  const statsLoading = batchesQuery.isLoading || farm.isLoading;
  const checklistLoading = batchesQuery.isLoading || scheduleQuery.isLoading;
  const [pageRef, areaRef, fit, rowsThatFit] = useFitToWindow(statsLoading || checklistLoading);

  const list = useListControls(schedule, {
    pageSize: rowsThatFit ?? DEFAULT_PAGE_SIZE,
    matches: (item, query, status) => (!status || item.status === status)
      && (!query || [item.name, item.note, item.ageLabel, STATUS[item.status]?.label].some((value) => String(value ?? "").toLowerCase().includes(query))),
  });

  // Open each batch's checklist on the page with the first vaccine still to give.
  const openedFor = useRef(null);
  const { setPage, pageSize, isFiltering } = list;
  useEffect(() => {
    if (!batch || !schedule.length || isFiltering) return;
    const key = `${batch.id}:${pageSize}`;
    if (openedFor.current === key) return;
    openedFor.current = key;
    const next = schedule.findIndex((item) => !item.completed);
    setPage(next < 0 ? 1 : Math.floor(next / pageSize) + 1);
  }, [batch, schedule, pageSize, isFiltering, setPage]);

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

  // Vaccines still to give across the farm, the most urgent first. A vaccine
  // due before the birds arrived has no date and is left out.
  const nextUp = useMemo(() => batches.flatMap((item) => (farm.schedules[item.id] ?? [])
    .filter((vaccine) => !vaccine.completed)
    .map((vaccine) => ({ batch: item, vaccine, due: dueDateFor(item, vaccine) }))
    .filter((entry) => entry.due))
    .sort((left, right) => left.due.localeCompare(right.due)), [batches, farm.schedules]);

  const [batchBoxRef, batchesThatFit] = useItemsThatFit(fit, BATCH_ROW_HEIGHT, { reserve: MORE_LINK_HEIGHT, total: overviewBatches.length });
  const [nextBoxRef, nextThatFit] = useItemsThatFit(fit, NEXT_ROW_HEIGHT);

  // The vaccine waiting for an answer to the "not due yet" warning.
  const [earlyItem, setEarlyItem] = useState(null);

  const toggle = (item) => {
    if (item.status === "upcoming") setEarlyItem(item);
    else void saveToggle(item);
  };

  const saveToggle = async (item) => {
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

  const shownBatches = batchesThatFit === null || batchesThatFit >= overviewBatches.length ? overviewBatches : overviewBatches.slice(0, batchesThatFit);

  return (
    <div
      ref={pageRef}
      className={`page-stack record-page vaccines ${fit ? "is-fit" : ""}`.trim()}
      style={fit ? { height: fit.height, marginBottom: fit.marginBottom } : undefined}
    >
      {(batchesQuery.error || farm.error) && <Notice tone="error">{(batchesQuery.error ?? farm.error).message}</Notice>}

      <section className="headline-stats" aria-label="Vaccination totals">
        <HeadlineCard
          label="Overdue" icon={TriangleAlert} loading={statsLoading}
          value={formatNumber(totals.overdue)}
          hint={totals.overdue ? `In ${totals.overdueBatches} ${totals.overdueBatches === 1 ? "batch" : "batches"}` : "Nothing overdue"}
        />
        <HeadlineCard
          label="Due this week" icon={CalendarClock} loading={statsLoading}
          value={formatNumber(totals.dueSoon)}
          hint="Across all batches"
        />
        <HeadlineCard
          label="Doses given" icon={ShieldCheck} loading={statsLoading}
          value={`${percentOf(totals.given, totals.total)}%`}
          hint={`${formatNumber(totals.given)} of ${formatNumber(totals.total)} on the schedules`}
        />
        <HeadlineCard
          label="Batches up to date" icon={CalendarCheck} loading={statsLoading}
          value={`${totals.upToDate} of ${batches.length}`}
          hint="With nothing overdue"
        />
      </section>

      <div className="record-layout">
        <section className="card card-flush record-list" ref={checklistRef} aria-label="Vaccination checklist">
          <header className="record-list-head">
            <h2 className="card-title">
              <CardHeading icon={ClipboardList} note={batch && `${batch.birdType} · ${formatNumber(batch.ageWeeks)} weeks old`}>Checklist</CardHeading>
            </h2>
            {!checklistLoading && current.total > 0 && (
              <div className="checklist-progress">
                <span className="toolbar-summary"><strong>{current.given} of {current.total}</strong> given</span>
                <ProgressBar value={current.given} total={current.total} label={`Vaccines given for ${batch ? batchLabel(batch) : "this batch"}`} />
              </div>
            )}
          </header>
          <ListToolbar
            list={list}
            searchLabel="Search vaccines"
            filterLabel="Status"
            allLabel="Every status"
            filterOptions={STATUS_FILTERS}
          >
            <div className="toolbar-select">
              <Select
                label="Batch"
                icon={Layers}
                value={batch?.id ?? ""}
                onChange={(event) => setChosenBatchId(event.target.value)}
                disabled={!batch}
                placeholder="No batches yet"
                options={batches.map((item) => ({ value: item.id, label: `${batchLabel(item)} · ${item.ageWeeks} weeks old` }))}
              />
            </div>
          </ListToolbar>

          <Notice tone="error">{error}</Notice>
          {scheduleQuery.error && <Notice tone="error">{scheduleQuery.error.message}</Notice>}

          <div ref={areaRef} className="record-table" aria-busy={isSaving}>
            <Table
              caption={batch ? `Vaccines for ${batchLabel(batch)}` : "Vaccines"}
              headers={["Given", "Vaccine", "Age", "Status"]}
              loading={checklistLoading}
              stackOnMobile
              empty={list.isFiltering ? (
                <EmptyState icon={Syringe} title="No matching vaccines" description="Try a different search or status."
                  action={<button className="secondary-button" type="button" onClick={list.clear}>Clear filters</button>} />
              ) : (
                <EmptyState icon={Syringe} title="No vaccines scheduled" description={`There is no vaccination schedule for ${batch?.birdType ?? "this bird type"} yet.`} />
              )}
              rows={list.visible.map((item) => {
                const status = STATUS[item.status] ?? STATUS.upcoming;
                const id = `vaccine-${item.vaccineId}`;
                return {
                  key: item.vaccineId,
                  cells: [
                    <span key="given" className={`vaccine-tick is-${item.status}`}>
                      {canEdit ? (
                        <input
                          id={id}
                          type="checkbox"
                          checked={item.completed}
                          disabled={isSaving}
                          onChange={() => toggle(item)}
                          aria-labelledby={`${id}-name`}
                          aria-describedby={`${id}-due`}
                        />
                      ) : item.completed ? (
                        <CircleCheck size={20} aria-label="Given" />
                      ) : (
                        <Circle size={20} aria-label="Not given" />
                      )}
                    </span>,
                    <span key="vaccine" className="two-line vaccine-cell">
                      <strong id={`${id}-name`}>{item.name}</strong>
                      <span title={item.note}>{item.note}</span>
                    </span>,
                    <span key="age" className="age-chip">{item.ageLabel}</span>,
                    <span key="status" className={`two-line status-cell is-${item.status}`}>
                      <Badge tone={status.tone}>{status.label}</Badge>
                      <span id={`${id}-due`}>{dueText(batch, item, todayKey)}</span>
                    </span>,
                  ],
                };
              })}
            />
          </div>
          {!checklistLoading && <Pagination page={list.page} pageSize={list.pageSize} total={list.filtered.length} onPageChange={list.setPage} label="Checklist pages" />}
        </section>

        <div className="record-aside">
          <Card title={<CardHeading icon={Layers}>All batches</CardHeading>} description="Needing attention first.">
            {statsLoading ? (
              <div className="skeleton-stack" aria-hidden="true">
                <span className="loading-skeleton" /><span className="loading-skeleton" /><span className="loading-skeleton" />
              </div>
            ) : (
              <div ref={batchBoxRef} className="upcoming-box">
                <ul className="batch-week-list">
                  {shownBatches.map((item) => {
                    const summary = summaries[item.id];
                    const status = batchStatus(summary);
                    const selected = item.id === batch?.id;
                    const given = summary ? percentOf(summary.given, summary.total) : 0;
                    return (
                      <li key={item.id} className={`batch-week is-${status?.bar ?? "good"}`}>
                        <button type="button" className="batch-pick" aria-pressed={selected} onClick={() => chooseBatch(item.id)}>
                          <span className="batch-week-text">
                            <strong title={batchLabel(item)}><span className="type-dot" style={{ background: colorForBirdType(item.birdType) }} aria-hidden="true" />{item.birdType} · {shortDate(item.arrivalDate)}</strong>
                            <span>{status ? status.label : "Loading"}{summary ? ` · ${summary.given}/${summary.total}` : ""}</span>
                          </span>
                          {summary && (
                            <span className="batch-week-rate">
                              <strong>{given}%<span className="visually-hidden"> given</span></strong>
                              <span className="survival-cell-bar" aria-hidden="true"><i style={{ width: `${given}%` }} /></span>
                            </span>
                          )}
                        </button>
                      </li>
                    );
                  })}
                </ul>
                {shownBatches.length < overviewBatches.length && (
                  <p className="more-note">+{formatNumber(overviewBatches.length - shownBatches.length)} more in the Batch menu</p>
                )}
              </div>
            )}
          </Card>

          <Card title={<CardHeading icon={CalendarClock}>Next up</CardHeading>} description="Vaccines still to give, across the farm.">
            {statsLoading ? (
              <div className="skeleton-stack" aria-hidden="true"><span className="loading-skeleton" /><span className="loading-skeleton" /></div>
            ) : nextUp.length ? (
              <div ref={nextBoxRef} className="upcoming-box">
                <ol className="upcoming-list">
                  {nextUp.slice(0, nextThatFit ?? nextUp.length).map(({ batch: item, vaccine, due }) => {
                    const days = daysBetween(todayKey, due);
                    return (
                      <li key={vaccine.vaccineId} style={{ "--type-color": days < 0 ? "var(--red-500)" : colorForBirdType(item.birdType) }}>
                        <span className="upcoming-date" aria-hidden="true">
                          <strong>{Number(due.slice(8))}</strong>
                          <span>{monthName(due)}</span>
                        </span>
                        <span className="upcoming-text">
                          <strong title={vaccine.name}>{vaccine.name}</strong>
                          <span>
                            <span className={`upcoming-when ${days < 0 ? "is-late" : days <= 7 ? "is-soon" : ""}`.trim()}>
                              {days < 0 ? `${formatNumber(-days)} ${days === -1 ? "day" : "days"} late` : days === 0 ? "Today" : `In ${formatNumber(days)} ${days === 1 ? "day" : "days"}`}
                            </span>
                            {" · "}{batchLabel(item)}
                          </span>
                        </span>
                      </li>
                    );
                  })}
                </ol>
              </div>
            ) : (
              <p className="card-empty-text">Every scheduled vaccine has been given.</p>
            )}
          </Card>
        </div>
      </div>

      {earlyItem && (
        <ConfirmDialog
          title="This vaccine is not due yet"
          message={`${earlyItem.name}: ${dueText(batch, earlyItem, todayKey).replace(/^Due/, "due")}. Mark it as given today anyway?`}
          confirmLabel="Mark as given"
          tone="primary"
          onCancel={() => setEarlyItem(null)}
          onConfirm={() => { setEarlyItem(null); void saveToggle(earlyItem); }}
        />
      )}
    </div>
  );
}
