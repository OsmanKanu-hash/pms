// Rules for income and expenditure. Each kind is its own permission area, so
// the check depends on the record and is done here rather than in the route.
import { withTransaction } from "../../config/db.js";
import { AppError } from "../../utils/AppError.js";
import { assertPermission, hasPermission } from "../../middleware/requirePermission.js";
import { changesBetween, fields, summaries } from "../audit/audit.describe.js";
import * as audit from "../audit/audit.service.js";
import * as repository from "./transactions.repository.js";

const KINDS = ["income", "expenditure"];

export function list(kind, user) {
  if (!KINDS.includes(kind)) throw AppError.badRequest("Choose income or expenditure.");
  assertPermission(user, kind, "read");
  return repository.list(kind);
}

export function create(data, user) {
  assertPermission(user, data.kind, "write");
  return withTransaction(async (client) => {
    const record = await repository.insert(data, user.id, client);
    await audit.record(user, {
      action: "create", area: record.kind, recordId: record.id,
      summary: summaries.transaction.create(record), changes: changesBetween(null, fields.transaction(record)),
    }, client);
    return record;
  });
}

async function findForWrite(id, user, client) {
  const record = await repository.findById(id, client);
  if (!record) throw AppError.notFound("Record not found.");
  assertPermission(user, record.kind, "write");
  return record;
}

export function update(id, data, user) {
  return withTransaction(async (client) => {
    const before = await findForWrite(id, user, client);
    const after = await repository.update(id, data, client);
    await audit.record(user, {
      action: "update", area: before.kind, recordId: id,
      summary: summaries.transaction.update(after), changes: changesBetween(fields.transaction(before), fields.transaction(after)),
    }, client);
    return after;
  });
}

export function remove(id, user) {
  return withTransaction(async (client) => {
    const record = await findForWrite(id, user, client);
    await repository.remove(id, client);
    await audit.record(user, {
      action: "delete", area: record.kind, recordId: id,
      summary: summaries.transaction.delete(record), changes: changesBetween(fields.transaction(record), null),
    }, client);
  });
}

// Totals for the dashboard and analysis page (called by the analysis module).
export async function summary(user) {
  if (!["analysis", "income", "expenditure"].some((area) => hasPermission(user, area, "read"))) {
    throw AppError.forbidden();
  }
  const rows = await repository.totalsByCategory();
  const byKind = (kind) => rows.filter((row) => row.kind === kind).map(({ label, value }) => ({ label, value }));
  const total = (items) => items.reduce((sum, item) => sum + item.value, 0);

  const incomeByCategory = byKind("income");
  const expenditureByCategory = byKind("expenditure");
  const totalIncome = total(incomeByCategory);
  const totalExpenditure = total(expenditureByCategory);
  return {
    totalIncome,
    totalExpenditure,
    netProfit: totalIncome - totalExpenditure,
    incomeByCategory,
    expenditureByCategory,
  };
}
