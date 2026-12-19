import { useQueries, useQuery } from "@tanstack/react-query";
import { useAuth } from "../../auth/AuthContext.jsx";
import { api } from "../../api/client.js";
import { queryKeys } from "../../api/queryKeys.js";
import { today } from "../../lib/format.js";
import { useDashboard } from "./useDashboard.js";
import { useFarmSummary } from "../birds/useBatches.js";
import { dueDateFor } from "../vaccines/schedule.js";

function addDays(dateKey, days) {
  const [year, month, day] = dateKey.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  date.setDate(date.getDate() + days);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function mondayOf(dateKey) {
  const [year, month, day] = dateKey.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  const weekday = (date.getDay() + 6) % 7;
  return addDays(dateKey, -weekday);
}

function monthStart(dateKey) {
  return `${dateKey.slice(0, 7)}-01`;
}

function groupEggs(records = []) {
  return records.reduce((days, record) => {
    const day = days[record.recordedOn] ?? { eggs: 0, layers: 0 };
    day.eggs += Number(record.eggs || 0);
    day.layers += Number(record.layersAliveOnDate || 0);
    days[record.recordedOn] = day;
    return days;
  }, {});
}

function displayDateKey(date) {
  const [year, month, day] = date.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export function useDashboardOverview() {
  const { canRead } = useAuth();
  const date = today();
  const weekStart = mondayOf(date);
  const priorWeekStart = addDays(weekStart, -7);
  const priorWeekEnd = addDays(weekStart, -1);
  const currentWeekEnd = addDays(weekStart, 6);
  const monthFirst = monthStart(date);

  const dashboardQuery = useDashboard();
  const summaryQuery = useFarmSummary();
  const canReadBatches = ["birds", "eggs", "mortality", "vaccines"].some(canRead);
  const batchesQuery = useQuery({
    queryKey: queryKeys.batches,
    queryFn: () => api.get("/batches"),
    enabled: canReadBatches,
  });
  const eggsQuery = useQuery({
    queryKey: queryKeys.eggs,
    queryFn: () => api.get("/eggs"),
    enabled: canRead("eggs"),
  });
  const mortalityQuery = useQuery({
    queryKey: queryKeys.mortality,
    queryFn: () => api.get("/mortality"),
    enabled: canRead("mortality"),
  });
  const incomeQuery = useQuery({
    queryKey: queryKeys.transactions("income"),
    queryFn: () => api.get("/transactions?kind=income"),
    enabled: canRead("income"),
  });
  const expenditureQuery = useQuery({
    queryKey: queryKeys.transactions("expenditure"),
    queryFn: () => api.get("/transactions?kind=expenditure"),
    enabled: canRead("expenditure"),
  });
  const batches = batchesQuery.data ?? [];
  const vaccineQueries = useQueries({
    queries: canRead("vaccines") ? batches.map((batch) => ({
      queryKey: queryKeys.vaccinations(batch.id),
      queryFn: () => api.get(`/batches/${batch.id}/vaccinations`),
      enabled: batchesQuery.isSuccess,
    })) : [],
  });

  const eggRecords = eggsQuery.data ?? [];
  const eggDays = groupEggs(eggRecords);
  const todayEggEntry = eggDays[date];
  const eggTrend = Array.from({ length: 7 }, (_, index) => {
    const day = addDays(date, index - 6);
    const entry = eggDays[day];
    return {
      date: day,
      eggs: entry?.eggs ?? 0,
      layers: entry?.layers ?? 0,
      percent: entry?.layers ? Math.round((entry.eggs / entry.layers) * 100) : null,
    };
  });

  const mortalityRecords = mortalityQuery.data ?? [];
  const deathsFor = (start, end) => mortalityRecords
    .filter((record) => record.recordedOn >= start && record.recordedOn <= end)
    .reduce((sum, record) => sum + Number(record.deaths || 0), 0);
  const weekDeaths = mortalityRecords
    .filter((record) => record.recordedOn >= weekStart && record.recordedOn <= date)
    .reduce((sum, record) => sum + Number(record.deaths || 0), 0);
  const elapsedWeekDays = Math.floor((new Date(`${date}T00:00:00`) - new Date(`${weekStart}T00:00:00`)) / 86_400_000);
  const priorComparableEnd = addDays(priorWeekStart, elapsedWeekDays);
  const priorComparableDeaths = deathsFor(priorWeekStart, priorComparableEnd);
  const mortalityTrend = Array.from({ length: 7 }, (_, index) => {
    const day = addDays(date, index - 6);
    const deaths = mortalityRecords.filter((record) => record.recordedOn === day)
      .reduce((sum, record) => sum + Number(record.deaths || 0), 0);
    return { date: day, deaths };
  });

  const monthIncomeRecords = (incomeQuery.data ?? []).filter((record) => record.recordedOn >= monthFirst && record.recordedOn <= date);
  const monthExpenditureRecords = (expenditureQuery.data ?? []).filter((record) => record.recordedOn >= monthFirst && record.recordedOn <= date);
  const monthIncome = monthIncomeRecords.reduce((sum, record) => sum + Number(record.amount || 0), 0);
  const monthExpenditure = monthExpenditureRecords.reduce((sum, record) => sum + Number(record.amount || 0), 0);
  const hasMonthlyFinance = monthIncomeRecords.length + monthExpenditureRecords.length > 0;

  const vaccinationItems = vaccineQueries.flatMap((query, index) => {
    const batch = batches[index];
    return (query.data ?? []).map((item) => ({
      ...item,
      batchId: batch.id,
      birdType: batch.birdType,
      arrivalDate: batch.arrivalDate,
      batch,
      // Batches carry their age on arrival, not their age in days, so the due
      // date is worked out the same way as on the Vaccines page.
      dueDate: dueDateFor(batch, item),
    }));
  }).sort((left, right) => {
    const rank = { overdue: 0, due: 1, upcoming: 2, done: 3 };
    return rank[left.status] - rank[right.status] || left.dueAgeDays - right.dueAgeDays;
  });

  const mortalityByCause = Object.values(mortalityRecords.reduce((causes, record) => {
    const label = String(record.cause || "Unspecified").trim() || "Unspecified";
    const key = label.toLocaleLowerCase();
    causes[key] ??= { label, value: 0 };
    causes[key].value += Number(record.deaths || 0);
    return causes;
  }, {})).sort((a, b) => b.value - a.value);

  return {
    date,
    dashboardQuery,
    summaryQuery,
    batchesQuery,
    batches,
    eggsQuery,
    eggRecords,
    eggsToday: todayEggEntry?.eggs ?? null,
    layingRate: todayEggEntry?.layers ? Math.round((todayEggEntry.eggs / todayEggEntry.layers) * 100) : null,
    eggTrend,
    hasEggTrend: eggTrend.some((day) => day.layers > 0),
    mortalityQuery,
    weekDeaths,
    priorComparableDeaths,
    mortalityTrend,
    mortalityByCause,
    incomeQuery,
    expenditureQuery,
    monthIncome,
    monthExpenditure,
    monthNet: monthIncome - monthExpenditure,
    hasMonthlyFinance,
    canReadBatches,
    canReadEggs: canRead("eggs"),
    canReadMortality: canRead("mortality"),
    canReadVaccines: canRead("vaccines"),
    canReadFinance: canRead("income") && canRead("expenditure"),
    vaccineQueries,
    vaccineItems: vaccinationItems,
    vaccinesLoading: canRead("vaccines") && (batchesQuery.isLoading || vaccineQueries.some((query) => query.isLoading)),
    vaccinesError: vaccineQueries.find((query) => query.error)?.error,
    monthStart: monthFirst,
    weekStart,
    priorWeekStart,
    priorWeekEnd,
    currentWeekEnd,
    displayDateKey,
  };
}
