// Rules for income and expenditure. Each kind is its own permission area, so
// the check depends on the record and is done here rather than in the route.
import { AppError } from "../../utils/AppError.js";
import { assertPermission, hasPermission } from "../../middleware/requirePermission.js";
import * as repository from "./transactions.repository.js";

const KINDS = ["income", "expenditure"];

export function list(kind, user) {
  if (!KINDS.includes(kind)) throw AppError.badRequest("Choose income or expenditure.");
  assertPermission(user, kind, "read");
  return repository.list(kind);
}

export function create(data, user) {
  assertPermission(user, data.kind, "write");
  return repository.insert(data, user.id);
}

async function findForWrite(id, user) {
  const record = await repository.findById(id);
  if (!record) throw AppError.notFound("Record not found.");
  assertPermission(user, record.kind, "write");
  return record;
}

export async function update(id, data, user) {
  await findForWrite(id, user);
  return repository.update(id, data);
}

export async function remove(id, user) {
  await findForWrite(id, user);
  await repository.remove(id);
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
