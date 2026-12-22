// Audit log (administrators only): every change made in the system, and every
// sign-in, failed sign-in and sign-out, newest first, as one full-width table.
// The only filter is the date. It is read-only: there is nothing here to edit
// or delete, and the server and database refuse it too. The server pages the
// list, because it keeps growing.
import { ChartColumn, Eye, Lock, ScrollText, ShieldAlert, UserRound } from "lucide-react";
import { useEffect, useState } from "react";
import { getRole } from "@shared/permissions.js";
import Card from "../../components/Card.jsx";
import CardHeading from "../../components/CardHeading.jsx";
import Dialog from "../../components/Dialog.jsx";
import EmptyState from "../../components/EmptyState.jsx";
import HeadlineCard from "../../components/HeadlineCard.jsx";
import Notice from "../../components/Notice.jsx";
import Pagination from "../../components/Pagination.jsx";
import Table from "../../components/Table.jsx";
import { useFitToWindow } from "../../hooks/useFitToWindow.js";
import { formatNumber, initials, longDate, shiftDate, today } from "../../lib/format.js";
import { actionFor, areaFor } from "./auditLabels.js";
import { useAuditLog, useAuditOverview } from "./useAuditLog.js";

const DEFAULT_PAGE_SIZE = 10;

const pad = (value) => String(value).padStart(2, "0");
const dateKeyOf = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
const plural = (count, one, many) => `${formatNumber(count)} ${count === 1 ? one : many}`;

// Midnight at the start of a day ("YYYY-MM-DD") in this browser's time zone, as
// the server expects it (an ISO time).
function startOfDay(dateKey) {
  const [year, month, day] = dateKey.split("-").map(Number);
  return new Date(year, month - 1, day).toISOString();
}

// The chosen dates as the server's from (included) and to (not included). Either
// can be empty. Half-typed years ("0002") are ignored, and dates entered the
// wrong way round are swapped.
function dateFilter(fromDate, toDate) {
  const usable = (value) => (/^2\d{3}-/.test(value) ? value : "");
  let [first, last] = [usable(fromDate), usable(toDate)];
  if (first && last && first > last) [first, last] = [last, first];
  return {
    from: first ? startOfDay(first) : undefined,
    to: last ? startOfDay(shiftDate(last, 1)) : undefined,
  };
}

function dayLabel(iso) {
  const date = new Date(iso);
  const key = dateKeyOf(date);
  const now = new Date();
  if (key === dateKeyOf(now)) return "Today";
  if (key === dateKeyOf(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1))) return "Yesterday";
  return longDate(key);
}

const timeOf = (iso) => new Date(iso).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
const fullTime = (iso) => new Date(iso).toLocaleString(undefined, { weekday: "long", year: "numeric", month: "long", day: "numeric", hour: "2-digit", minute: "2-digit", second: "2-digit" });
const roleOf = (entry) => (entry.actorRole ? getRole(entry.actorRole)?.label ?? entry.actorRole : "Not signed in");

function Actor({ entry }) {
  const known = Boolean(entry.actorId);
  return (
    <span className={`audit-actor ${known ? "" : "is-unknown"}`.trim()}>
      <span className="avatar" aria-hidden="true">{known ? initials(entry.actorName) : <UserRound size={15} />}</span>
      <span className="two-line">
        <strong>{entry.actorName}</strong>
        <span>{roleOf(entry)}</span>
      </span>
    </span>
  );
}

function ActionLabel({ action }) {
  const { label, tone, icon: Icon } = actionFor(action);
  return <span className={`audit-action is-${tone}`}><Icon size={13} aria-hidden="true" />{label}</span>;
}

// What changed, as a small table. Something added shows its values, something
// deleted what it held, and an edit shows each changed field before and after.
function ChangesTable({ entry }) {
  const changes = entry.changes ?? [];
  if (changes.length === 0) return null;
  const isEdit = changes.some((change) => "from" in change && "to" in change) || entry.action === "update";
  const isDelete = !isEdit && changes.every((change) => !("to" in change));
  return (
    <table className="audit-changes">
      <caption className="visually-hidden">What changed</caption>
      <thead>
        <tr>
          <th scope="col">Field</th>
          {isEdit ? <><th scope="col">Before</th><th scope="col">After</th></> : <th scope="col">{isDelete ? "Was" : "Value"}</th>}
        </tr>
      </thead>
      <tbody>
        {changes.map((change) => (
          <tr key={change.field}>
            <th scope="row">{change.field}</th>
            {isEdit ? (
              <>
                <td className="is-before">{change.from === undefined || change.from === "" ? "—" : change.from}</td>
                <td className="is-after">{change.to === undefined || change.to === "" ? "—" : change.to}</td>
              </>
            ) : (
              <td>{isDelete ? change.from : change.to}</td>
            )}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default function AuditLogPage() {
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [page, setPage] = useState(1);
  const [openEntry, setOpenEntry] = useState(null);

  const overviewQuery = useAuditOverview();
  const overview = overviewQuery.data;
  const firstLoad = overviewQuery.isLoading;
  const [pageRef, areaRef, fit, rowsThatFit] = useFitToWindow(firstLoad);
  const pageSize = rowsThatFit ?? DEFAULT_PAGE_SIZE;

  const { from, to } = dateFilter(fromDate, toDate);
  const listQuery = useAuditLog({ page, pageSize, from, to });
  const entries = listQuery.data?.entries ?? [];
  const total = listQuery.data?.total ?? 0;
  const loading = listQuery.isLoading;
  const isFiltering = Boolean(fromDate || toDate);

  // Fewer rows fit after a resize: stay on a page that exists.
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  useEffect(() => {
    if (listQuery.data && page > pageCount) setPage(pageCount);
  }, [listQuery.data, page, pageCount]);

  const choose = (setter) => (event) => { setter(event.target.value); setPage(1); };
  const clearDates = () => { setFromDate(""); setToDate(""); setPage(1); };

  const empty = isFiltering ? (
    <EmptyState icon={ScrollText} title="No entries on these dates" description="Choose different dates, or clear them to see everything."
      action={<button className="secondary-button" type="button" onClick={clearDates}>Clear dates</button>} />
  ) : (
    <EmptyState icon={ScrollText} title="No activity yet" description="Changes, sign-ins and sign-outs appear here as people use the system." />
  );

  return (
    <div
      ref={pageRef}
      className={`page-stack record-page audit ${fit ? "is-fit" : ""}`.trim()}
      style={fit ? { height: fit.height, marginBottom: fit.marginBottom } : undefined}
    >
      {(overviewQuery.error || listQuery.error) && <Notice tone="error">{(listQuery.error ?? overviewQuery.error).message}</Notice>}

      <section className="headline-stats" aria-label="Audit log totals">
        <HeadlineCard
          label="Entries today" icon={ScrollText} loading={firstLoad}
          value={formatNumber(overview?.today ?? 0)}
          hint="Changes, sign-ins and sign-outs"
        />
        <HeadlineCard
          label="Changes, last 7 days" icon={ChartColumn} loading={firstLoad}
          value={formatNumber(overview?.recentChanges ?? 0)}
          hint={`Made by ${plural(overview?.recentPeople ?? 0, "person", "people")}`}
        />
        <HeadlineCard
          label="Failed sign-ins, 7 days" icon={ShieldAlert} loading={firstLoad}
          value={formatNumber(overview?.recentFailedSignIns ?? 0)}
          hint={overview?.lastFailedSignIn ? `Last: ${dayLabel(overview.lastFailedSignIn)}, ${timeOf(overview.lastFailedSignIn)}` : "None recorded"}
        />
        <HeadlineCard
          label="Entries kept" icon={Lock} loading={firstLoad}
          value={formatNumber(overview?.total ?? 0)}
          hint="Never edited or deleted"
        />
      </section>

      <div className="record-layout">
        <Card flush className="record-list" aria-label="Audit log entries">
          <header className="record-list-head">
            <h2 className="card-title">
              <CardHeading icon={ScrollText} note={!loading && plural(total, "entry", "entries")}>Activity</CardHeading>
            </h2>
            <span className="audit-readonly" title="Entries cannot be edited or deleted, by anyone.">
              <Lock size={13} aria-hidden="true" />Read-only
            </span>
          </header>

          <div className="data-toolbar audit-dates" role="group" aria-label="Filter by date">
            <label><span>From</span><input type="date" value={fromDate} max={toDate || today()} onChange={choose(setFromDate)} /></label>
            <label><span>To</span><input type="date" value={toDate} min={fromDate || undefined} max={today()} onChange={choose(setToDate)} /></label>
            {isFiltering && <button className="ghost-button" type="button" onClick={clearDates}>Clear dates</button>}
          </div>

          <div ref={areaRef} className="record-table">
            <Table
              caption="Audit log entries, newest first"
              headers={["Date", "Time", "User", "Role", "Action", "Area", "Details"]}
              showActions
              loading={loading}
              stackOnMobile
              empty={empty}
              rows={entries.map((entry) => {
                const { label: areaLabel, icon: AreaIcon } = areaFor(entry.area);
                return {
                  key: entry.id,
                  cells: [
                    <span key="date" className="audit-date">{dayLabel(entry.occurredAt)}</span>,
                    timeOf(entry.occurredAt),
                    <span key="user" className="audit-user" title={entry.actorName}>{entry.actorName}</span>,
                    roleOf(entry),
                    <ActionLabel key="action" action={entry.action} />,
                    <span key="area" className="audit-area"><AreaIcon size={14} aria-hidden="true" />{areaLabel}</span>,
                    <span key="details" className="audit-summary" title={entry.summary}>{entry.summary}</span>,
                  ],
                  actions: (
                    <div className="row-actions">
                      <button type="button" onClick={() => setOpenEntry(entry)} aria-label={`Details: ${entry.summary}`} title="Details">
                        <Eye size={16} aria-hidden="true" />
                      </button>
                    </div>
                  ),
                };
              })}
            />
          </div>
          {!loading && <Pagination page={Math.min(page, pageCount)} pageSize={pageSize} total={total} onPageChange={setPage} label="Audit log pages" />}
        </Card>
      </div>

      <Dialog
        open={Boolean(openEntry)}
        title={openEntry ? `${actionFor(openEntry.action).label} · ${areaFor(openEntry.area).label}` : ""}
        description={openEntry ? `${fullTime(openEntry.occurredAt)}` : ""}
        onClose={() => setOpenEntry(null)}
      >
        {openEntry && (
          <div className="audit-detail">
            <Actor entry={openEntry} />
            <p className="audit-detail-summary">{openEntry.summary}</p>
            <ChangesTable entry={openEntry} />
            <p className="audit-detail-note"><Lock size={13} aria-hidden="true" />Audit entries cannot be edited or deleted, by anyone.</p>
            <div className="form-actions">
              <button className="secondary-button" type="button" onClick={() => setOpenEntry(null)}>Close</button>
            </div>
          </div>
        )}
      </Dialog>
    </div>
  );
}
