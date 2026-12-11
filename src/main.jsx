import React, { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowLeft,
  BarChart3,
  Bird,
  BookOpen,
  CalendarCheck,
  Check,
  CircleDollarSign,
  Egg,
  Home,
  Pencil,
  Plus,
  ReceiptText,
  Save,
  ShieldCheck,
  Skull,
  Sprout,
  Trash2,
  UserRound,
  Wheat,
  X,
} from "lucide-react";
import "./styles.css";

const birdTypes = ["Broilers", "Layers", "Noilers"];

const pages = [
  { id: "dashboard", label: "Dashboard", icon: Home },
  { id: "analysis", label: "Analysis", icon: BarChart3 },
  { id: "income", label: "Income", icon: CircleDollarSign },
  { id: "expenditure", label: "Expenditures", icon: ReceiptText },
  { id: "birds", label: "Birds", icon: Bird },
  { id: "eggs", label: "Eggs", icon: Egg },
  { id: "mortality", label: "Mortality", icon: Skull },
  { id: "vaccines", label: "Vaccines", icon: CalendarCheck },
  { id: "feeding", label: "Feeding", icon: Wheat },
  { id: "formula", label: "Formula", icon: Sprout },
  { id: "notes", label: "Notes", icon: BookOpen },
  { id: "access", label: "Role Access", icon: ShieldCheck },
];

const roleDefinitions = [
  {
    id: "administrator",
    label: "Administrator",
    description: "Full system access, including user and role management.",
    pages: pages.map((page) => page.id),
    write: ["income", "expenditure", "birds", "eggs", "mortality", "vaccines", "formula", "access"],
  },
  {
    id: "manager",
    label: "Farm Manager",
    description: "Manage all farm operations and reports, without changing user access.",
    pages: pages.filter((page) => page.id !== "access").map((page) => page.id),
    write: ["income", "expenditure", "birds", "eggs", "mortality", "vaccines", "formula"],
  },
  {
    id: "attendant",
    label: "Farm Attendant",
    description: "Record daily flock activity and view operational guidance.",
    pages: ["dashboard", "birds", "eggs", "mortality", "vaccines", "feeding", "notes"],
    write: ["birds", "eggs", "mortality", "vaccines"],
  },
  {
    id: "finance",
    label: "Finance Officer",
    description: "Maintain financial records and review farm performance.",
    pages: ["dashboard", "analysis", "income", "expenditure", "feeding", "notes"],
    write: ["income", "expenditure"],
  },
  {
    id: "viewer",
    label: "Viewer",
    description: "View farm information without making changes.",
    pages: ["dashboard", "analysis", "feeding", "notes"],
    write: [],
  },
];

const initialUsers = [
  { id: "amina-kamara", name: "Amina Kamara", role: "administrator" },
  { id: "mohamed-jalloh", name: "Mohamed Jalloh", role: "manager" },
  { id: "fatmata-bangura", name: "Fatmata Bangura", role: "attendant" },
  { id: "ibrahim-sesay", name: "Ibrahim Sesay", role: "finance" },
  { id: "guest-viewer", name: "Guest Viewer", role: "viewer" },
];

const vaccines = [
  { id: "day-1-mareks", age: "Day 1", name: "Marek's Disease", note: "Give at hatchery by subcutaneous injection before chicks mix with older birds." },
  { id: "day-1-nd-ib", age: "Day 1", name: "Newcastle + Infectious Bronchitis", note: "Hatchery spray or eye drop where available; confirm product label and local need." },
  { id: "day-7-newcastle", age: "Day 7", name: "Newcastle Disease", note: "Administer by eye drop or clean drinking water after withholding water briefly." },
  { id: "day-10-gumboro-1", age: "Day 10", name: "Gumboro / IBD 1", note: "First infectious bursal disease dose, commonly given through drinking water." },
  { id: "day-14-newcastle-booster", age: "Day 14", name: "Newcastle Booster", note: "Repeat Newcastle protection by eye drop or drinking water." },
  { id: "day-21-gumboro-2", age: "Day 21", name: "Gumboro / IBD 2", note: "Second IBD dose for stronger early protection; use only clean, chlorine-free water." },
  { id: "week-4-newcastle", age: "Week 4", name: "Newcastle Lasota", note: "Booster dose before the grower period; eye drop, spray, or drinking water." },
  { id: "week-5-fowl-pox", age: "Week 5", name: "Fowl Pox", note: "Wing-web stab method; check take after 7-10 days." },
  { id: "week-8-nd-ib", age: "Week 8", name: "Newcastle + Infectious Bronchitis", note: "Grower booster through drinking water or coarse spray." },
  { id: "week-16-prelay", age: "Week 16", name: "Pre-Lay ND + IB Killed Vaccine", note: "Inject subcutaneously or intramuscularly according to manufacturer directions." },
  { id: "week-19-newcastle-prelay", age: "Week 19", name: "Newcastle Pre-Lay Booster", note: "Final pre-lay booster before production; repeat later based on farm program." },
];

const defaultFormulas = [
  {
    id: "starter",
    stage: "Starter Stage",
    age: "Week 0-6",
    ingredients: [
      ["Maize", 50],
      ["Rice Bran", 15],
      ["Fish Meal", 12],
      ["Concentrate", 18],
      ["Limestone", 5],
    ],
  },
  {
    id: "grower",
    stage: "Grower Stage",
    age: "Week 7-17",
    ingredients: [
      ["Maize", 52],
      ["Rice Bran", 22],
      ["Fish Meal", 8],
      ["Concentrate", 14],
      ["Limestone", 4],
    ],
  },
  {
    id: "layer",
    stage: "Layer Stage",
    age: "Week 18+",
    ingredients: [
      ["Maize", 50],
      ["Rice Bran", 20],
      ["Fish Meal", 10],
      ["Concentrate", 15],
      ["Limestone", 5],
    ],
  },
];

const notes = [
  {
    id: "hygiene",
    title: "Poultry Hygiene",
    body: "Clean drinkers daily, remove wet litter, disinfect equipment between batches, and keep the poultry house dry. Good hygiene reduces disease pressure and helps birds convert feed better.",
  },
  {
    id: "vaccination",
    title: "Vaccination Importance",
    body: "Vaccines protect birds before disease outbreaks occur. Follow the schedule, keep vaccines cold before use, use clean water, and record every completed vaccination.",
  },
  {
    id: "feeding",
    title: "Feeding Practices",
    body: "Feed birds at consistent times and adjust quantity as age, weather, and production level change. Always provide clean water because poor water intake reduces feed intake.",
  },
  {
    id: "disease",
    title: "Disease Prevention",
    body: "Restrict unnecessary visitors, isolate sick birds, remove dead birds quickly, and report unusual deaths. Early action prevents farm-wide losses.",
  },
  {
    id: "brooding",
    title: "Brooding Management",
    body: "Keep chicks warm, dry, and close to feed and clean water during the first weeks. Watch chick behavior: crowding means cold, panting means excess heat.",
  },
  {
    id: "layers",
    title: "Layer Management",
    body: "Provide enough nesting space, calcium-rich feed, clean water, and stable lighting. Collect eggs frequently to reduce breakage and contamination.",
  },
];

const initialBatches = [
  { id: crypto.randomUUID(), type: "Layers", count: 500, arrivalDate: today(), ageWeeks: 20 },
];

function today() {
  return new Date().toISOString().slice(0, 10);
}

function loadRecords(key, fallback) {
  try {
    const stored = localStorage.getItem(key);
    return stored ? JSON.parse(stored) : fallback;
  } catch {
    return fallback;
  }
}

function getRole(roleId) {
  return roleDefinitions.find((role) => role.id === roleId) ?? roleDefinitions.at(-1);
}

function App() {
  const [activePage, setActivePage] = useState("dashboard");
  const [users, setUsers] = useState(() => loadRecords("pms-users", initialUsers));
  const [activeUserId, setActiveUserId] = useState(() => loadRecords("pms-active-user", initialUsers[0].id));
  const [batches, setBatches] = useState(() => loadRecords("pms-batches", initialBatches));
  const [eggRecords, setEggRecords] = useState(() =>
    loadRecords("pms-eggs", [{ id: crypto.randomUUID(), date: today(), eggs: 420 }]),
  );
  const [incomeRecords, setIncomeRecords] = useState(() => loadRecords("pms-income", []));
  const [expenditureRecords, setExpenditureRecords] = useState(() => loadRecords("pms-expenditures", []));
  const [mortalityRecords, setMortalityRecords] = useState(() => loadRecords("pms-mortality", []));
  const [completedVaccines, setCompletedVaccines] = useState(() => loadRecords("pms-vaccines", {}));
  const [formulas, setFormulas] = useState(() => loadRecords("pms-formulas", defaultFormulas));
  const [selectedNoteId, setSelectedNoteId] = useState(null);
  const [batchForm, setBatchForm] = useState({ type: "Layers", count: "", arrivalDate: today(), ageWeeks: "" });
  const [eggForm, setEggForm] = useState({ date: today(), eggs: "" });
  const [incomeForm, setIncomeForm] = useState({ date: today(), type: "", amount: "" });
  const [expenditureForm, setExpenditureForm] = useState({ date: today(), type: "", amount: "" });
  const [mortalityForm, setMortalityForm] = useState({ date: today(), deaths: "", cause: "", type: "Layers" });
  const [formulaForm, setFormulaForm] = useState(emptyFormulaForm());
  const [editingBatchId, setEditingBatchId] = useState(null);
  const [editingEggId, setEditingEggId] = useState(null);
  const [editingIncomeId, setEditingIncomeId] = useState(null);
  const [editingExpenditureId, setEditingExpenditureId] = useState(null);
  const [editingMortalityId, setEditingMortalityId] = useState(null);
  const [editingFormulaId, setEditingFormulaId] = useState(null);
  const [eggWarning, setEggWarning] = useState("");
  const [mortalityWarning, setMortalityWarning] = useState("");
  const [userForm, setUserForm] = useState({ name: "", role: "attendant" });
  const [accessNotice, setAccessNotice] = useState("");

  const currentUser = users.find((user) => user.id === activeUserId) ?? users[0] ?? initialUsers[0];
  const currentRole = getRole(currentUser.role);
  const visiblePages = pages.filter((page) => currentRole.pages.includes(page.id));

  const totals = useMemo(() => {
    const registered = batches.reduce((sum, batch) => sum + Number(batch.count), 0);
    const deaths = mortalityRecords.reduce((sum, record) => sum + Number(record.deaths), 0);
    const layers = batches
      .filter((batch) => batch.type === "Layers")
      .reduce((sum, batch) => sum + Number(batch.count), 0);
    const layerDeaths = mortalityRecords
      .filter((record) => record.type === "Layers")
      .reduce((sum, record) => sum + Number(record.deaths), 0);

    return {
      registered,
      deaths,
      available: Math.max(registered - deaths, 0),
      layersPresent: Math.max(layers - layerDeaths, 0),
      byType: getAvailableBirdsByType(batches, mortalityRecords),
    };
  }, [batches, mortalityRecords]);

  const averageAge = useMemo(() => {
    if (!batches.length) return 0;
    return Math.round(batches.reduce((sum, batch) => sum + Number(batch.ageWeeks), 0) / batches.length);
  }, [batches]);

  const feedPlan = useMemo(() => {
    const dominantType = batches[0]?.type ?? "Layers";
    const gramsPerBird = getDailyFeedGrams(dominantType, averageAge);
    const totalKg = (totals.available * gramsPerBird) / 1000;
    return {
      birdType: dominantType,
      ageWeeks: averageAge,
      morning: totalKg * 0.36,
      afternoon: totalKg * 0.28,
      evening: totalKg * 0.36,
      total: totalKg,
    };
  }, [averageAge, batches, totals.available]);

  const financials = useMemo(
    () => buildFinancialSummary(incomeRecords, expenditureRecords),
    [incomeRecords, expenditureRecords],
  );

  const analysis = useMemo(
    () => buildAnalysis({ batches, eggRecords, mortalityRecords, completedVaccines, totals, feedPlan, financials }),
    [batches, eggRecords, mortalityRecords, completedVaccines, totals, feedPlan, financials],
  );

  useEffect(() => localStorage.setItem("pms-batches", JSON.stringify(batches)), [batches]);
  useEffect(() => localStorage.setItem("pms-eggs", JSON.stringify(eggRecords)), [eggRecords]);
  useEffect(() => localStorage.setItem("pms-income", JSON.stringify(incomeRecords)), [incomeRecords]);
  useEffect(() => localStorage.setItem("pms-expenditures", JSON.stringify(expenditureRecords)), [expenditureRecords]);
  useEffect(() => localStorage.setItem("pms-mortality", JSON.stringify(mortalityRecords)), [mortalityRecords]);
  useEffect(() => localStorage.setItem("pms-vaccines", JSON.stringify(completedVaccines)), [completedVaccines]);
  useEffect(() => localStorage.setItem("pms-formulas", JSON.stringify(formulas)), [formulas]);
  useEffect(() => localStorage.setItem("pms-users", JSON.stringify(users)), [users]);
  useEffect(() => localStorage.setItem("pms-active-user", activeUserId), [activeUserId]);
  useEffect(() => {
    if (!currentRole.pages.includes(activePage)) {
      setActivePage("dashboard");
      setSelectedNoteId(null);
    }
  }, [activePage, currentRole]);

  function canAccess(pageId) {
    return currentRole.pages.includes(pageId);
  }

  function canWrite(pageId) {
    return currentRole.write.includes(pageId);
  }

  function changePage(pageId) {
    if (!canAccess(pageId)) return;
    setActivePage(pageId);
    setSelectedNoteId(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function changeActiveUser(userId) {
    const nextUser = users.find((user) => user.id === userId);
    if (!nextUser) return;
    const nextRole = getRole(nextUser.role);
    setActiveUserId(userId);
    setSelectedNoteId(null);
    setAccessNotice("");
    if (!nextRole.pages.includes(activePage)) setActivePage("dashboard");
  }

  function saveUser(event) {
    event.preventDefault();
    if (!canWrite("access")) return;
    const name = userForm.name.trim();
    if (!name) return;
    setUsers((current) => [...current, { id: crypto.randomUUID(), name, role: userForm.role }]);
    setUserForm({ name: "", role: "attendant" });
    setAccessNotice(`${name} was added with ${getRole(userForm.role).label} access.`);
  }

  function changeUserRole(userId, role) {
    if (!canWrite("access")) return;
    const user = users.find((item) => item.id === userId);
    if (!user || user.role === role) return;
    const administrators = users.filter((item) => item.role === "administrator");
    if (user.role === "administrator" && administrators.length === 1) {
      setAccessNotice("Keep at least one administrator in the system.");
      return;
    }
    setUsers((current) => current.map((item) => (item.id === userId ? { ...item, role } : item)));
    setAccessNotice(`${user.name}'s access was updated to ${getRole(role).label}.`);
  }

  function removeUser(userId) {
    if (!canWrite("access") || userId === currentUser.id) return;
    const user = users.find((item) => item.id === userId);
    if (!user) return;
    const administrators = users.filter((item) => item.role === "administrator");
    if (user.role === "administrator" && administrators.length === 1) {
      setAccessNotice("Keep at least one administrator in the system.");
      return;
    }
    setUsers((current) => current.filter((item) => item.id !== userId));
    setAccessNotice(`${user.name} was removed from the system.`);
  }

  function saveBatch(event) {
    event.preventDefault();
    if (!canWrite("birds")) return;
    if (!batchForm.count || !batchForm.ageWeeks) return;

    const nextBatch = {
      id: editingBatchId ?? crypto.randomUUID(),
      type: batchForm.type,
      count: Number(batchForm.count),
      arrivalDate: batchForm.arrivalDate,
      ageWeeks: Number(batchForm.ageWeeks),
    };

    setBatches((current) =>
      editingBatchId ? current.map((batch) => (batch.id === editingBatchId ? nextBatch : batch)) : [...current, nextBatch],
    );
    resetBatchForm();
  }

  function saveEggRecord(event) {
    event.preventDefault();
    if (!canWrite("eggs")) return;
    const eggs = Number(eggForm.eggs);
    if (eggForm.eggs === "") return;
    if (eggs > totals.layersPresent) {
      setEggWarning("Cannot calculate production percentage: eggs produced is more than the layers registered.");
      return;
    }

    const nextRecord = { id: editingEggId ?? crypto.randomUUID(), date: eggForm.date, eggs };
    setEggRecords((current) =>
      editingEggId ? current.map((record) => (record.id === editingEggId ? nextRecord : record)) : [nextRecord, ...current],
    );
    resetEggForm();
  }

  function saveIncome(event) {
    event.preventDefault();
    if (!canWrite("income")) return;
    const amount = Number(incomeForm.amount);
    const type = incomeForm.type.trim();
    if (!type || !Number.isFinite(amount) || amount <= 0) return;

    const nextRecord = {
      id: editingIncomeId ?? crypto.randomUUID(),
      date: incomeForm.date,
      type,
      amount,
    };

    setIncomeRecords((current) =>
      editingIncomeId ? current.map((record) => (record.id === editingIncomeId ? nextRecord : record)) : [nextRecord, ...current],
    );
    resetIncomeForm();
  }

  function saveExpenditure(event) {
    event.preventDefault();
    if (!canWrite("expenditure")) return;
    const amount = Number(expenditureForm.amount);
    const type = expenditureForm.type.trim();
    if (!type || !Number.isFinite(amount) || amount <= 0) return;

    const nextRecord = {
      id: editingExpenditureId ?? crypto.randomUUID(),
      date: expenditureForm.date,
      type,
      amount,
    };

    setExpenditureRecords((current) =>
      editingExpenditureId
        ? current.map((record) => (record.id === editingExpenditureId ? nextRecord : record))
        : [nextRecord, ...current],
    );
    resetExpenditureForm();
  }

  function saveMortality(event) {
    event.preventDefault();
    if (!canWrite("mortality")) return;
    if (!mortalityForm.deaths || !mortalityForm.cause || !mortalityForm.type) return;
    const existingRecord = mortalityRecords.find((record) => record.id === editingMortalityId);
    const existingDeathsForType = existingRecord?.type === mortalityForm.type ? Number(existingRecord.deaths) : 0;
    const availableForType = (totals.byType[mortalityForm.type] ?? 0) + existingDeathsForType;
    if (Number(mortalityForm.deaths) > availableForType) {
      setMortalityWarning(`Cannot record this mortality: ${mortalityForm.type} has only ${availableForType} birds available.`);
      return;
    }

    const nextRecord = {
      id: editingMortalityId ?? crypto.randomUUID(),
      date: mortalityForm.date,
      deaths: Number(mortalityForm.deaths),
      cause: mortalityForm.cause,
      type: mortalityForm.type,
    };

    setMortalityRecords((current) =>
      editingMortalityId ? current.map((record) => (record.id === editingMortalityId ? nextRecord : record)) : [nextRecord, ...current],
    );
    resetMortalityForm();
  }

  function saveFormula(event) {
    event.preventDefault();
    if (!canWrite("formula")) return;
    if (!formulaForm.stage || !formulaForm.age) return;
    const ingredients = formulaForm.ingredients
      .filter((item) => item.name.trim() && item.percent !== "")
      .map((item) => [item.name.trim(), Number(item.percent)]);
    if (!ingredients.length) return;

    const nextFormula = {
      id: editingFormulaId ?? crypto.randomUUID(),
      stage: formulaForm.stage,
      age: formulaForm.age,
      ingredients,
    };

    setFormulas((current) =>
      editingFormulaId
        ? current.map((formula) => (formula.id === editingFormulaId ? nextFormula : formula))
        : [...current, nextFormula],
    );
    resetFormulaForm();
  }

  function editBatch(batch) {
    setEditingBatchId(batch.id);
    setBatchForm({ type: batch.type, count: String(batch.count), arrivalDate: batch.arrivalDate, ageWeeks: String(batch.ageWeeks) });
  }

  function editEggRecord(record) {
    setEditingEggId(record.id);
    setEggForm({ date: record.date, eggs: String(record.eggs) });
    setEggWarning("");
  }

  function editIncome(record) {
    setEditingIncomeId(record.id);
    setIncomeForm({ date: record.date, type: record.type, amount: String(record.amount) });
  }

  function editExpenditure(record) {
    setEditingExpenditureId(record.id);
    setExpenditureForm({ date: record.date, type: record.type, amount: String(record.amount) });
  }

  function editMortality(record) {
    setEditingMortalityId(record.id);
    setMortalityForm({ date: record.date, deaths: String(record.deaths), cause: record.cause, type: record.type ?? "Layers" });
    setMortalityWarning("");
  }

  function editFormula(formula) {
    setEditingFormulaId(formula.id);
    setFormulaForm({
      stage: formula.stage,
      age: formula.age,
      ingredients: formula.ingredients.map(([name, percent]) => ({ name, percent: String(percent) })),
    });
  }

  function resetBatchForm() {
    setEditingBatchId(null);
    setBatchForm({ type: "Layers", count: "", arrivalDate: today(), ageWeeks: "" });
  }

  function resetEggForm() {
    setEditingEggId(null);
    setEggForm({ date: today(), eggs: "" });
    setEggWarning("");
  }

  function resetIncomeForm() {
    setEditingIncomeId(null);
    setIncomeForm({ date: today(), type: "", amount: "" });
  }

  function resetExpenditureForm() {
    setEditingExpenditureId(null);
    setExpenditureForm({ date: today(), type: "", amount: "" });
  }

  function resetMortalityForm() {
    setEditingMortalityId(null);
    setMortalityForm({ date: today(), deaths: "", cause: "", type: "Layers" });
    setMortalityWarning("");
  }

  function resetFormulaForm() {
    setEditingFormulaId(null);
    setFormulaForm(emptyFormulaForm());
  }

  function updateIngredient(index, field, value) {
    setFormulaForm((current) => ({
      ...current,
      ingredients: current.ingredients.map((item, itemIndex) =>
        itemIndex === index ? { ...item, [field]: value } : item,
      ),
    }));
  }

  function addIngredientRow() {
    setFormulaForm((current) => ({
      ...current,
      ingredients: [...current.ingredients, { name: "", percent: "" }],
    }));
  }

  function removeIngredientRow(index) {
    setFormulaForm((current) => ({
      ...current,
      ingredients: current.ingredients.filter((_, itemIndex) => itemIndex !== index),
    }));
  }

  function toggleVaccine(id) {
    if (!canWrite("vaccines")) return;
    setCompletedVaccines((current) => ({ ...current, [id]: !current[id] }));
  }

  const currentPage = pages.find((page) => page.id === activePage);
  const CurrentIcon = currentPage?.icon ?? Home;

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <Bird aria-hidden="true" />
          <div>
            <span>Poultry</span>
            <strong>Farm Manager</strong>
          </div>
        </div>
        <nav>
          {visiblePages.map((page) => {
            const Icon = page.icon;
            return (
              <button
                className={activePage === page.id ? "active" : ""}
                key={page.id}
                type="button"
                onClick={() => changePage(page.id)}
              >
                <Icon size={18} />
                {page.label}
              </button>
            );
          })}
        </nav>
        <div className="sidebar-user">
          <span>Current access</span>
          <strong>{currentRole.label}</strong>
          <small>{currentRole.description}</small>
        </div>
      </aside>

      <section className="workspace">
        <header className="topbar">
          <div>
            <p className="topbar-kicker">POULTRY FARM MANAGEMENT</p>
            <h1>{currentPage?.label ?? "Dashboard"}</h1>
            <span className="topbar-subtitle">A clearer view of your flock, production and farm performance.</span>
          </div>
          <div className="topbar-actions">
            <label className="user-switcher">
              <UserRound size={18} aria-hidden="true" />
              <span>
                Active user
                <select value={currentUser.id} onChange={(event) => changeActiveUser(event.target.value)} aria-label="Active user">
                  {users.map((user) => <option key={user.id} value={user.id}>{user.name} · {getRole(user.role).label}</option>)}
                </select>
              </span>
            </label>
            <div className="date-pill">
              <CurrentIcon size={18} />
              {new Date().toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })}
            </div>
          </div>
        </header>

        <section className="metrics" aria-label="Farm summary">
          <Metric label="Registered birds" value={totals.registered} />
          <Metric label="Deaths recorded" value={totals.deaths} />
          <Metric label="Birds available" value={totals.available} tone="good" />
          <Metric label="Layers present" value={totals.layersPresent} />
        </section>

        <div className="page-panel">
          {activePage === "dashboard" && (
            <DashboardPage
              setActivePage={changePage}
              canAccess={canAccess}
              canWrite={canWrite}
              eggRecords={eggRecords}
              feedPlan={feedPlan}
              completedVaccines={completedVaccines}
              financials={financials}
            />
          )}

          {activePage === "analysis" && (
            <AnalysisPage analysis={analysis} />
          )}

          {activePage === "income" && (
            <Module title="Income Records" icon={<CircleDollarSign />}>
              {canWrite("income") && <form className="finance-form" onSubmit={saveIncome}>
                <label>
                  Date
                  <input type="date" value={incomeForm.date} onChange={(event) => setIncomeForm({ ...incomeForm, date: event.target.value })} />
                </label>
                <label>
                  Income type
                  <input value={incomeForm.type} onChange={(event) => setIncomeForm({ ...incomeForm, type: event.target.value })} placeholder="e.g. Egg sales" />
                </label>
                <label>
                  Amount in Leones
                  <input type="number" min="1" step="0.01" value={incomeForm.amount} onChange={(event) => setIncomeForm({ ...incomeForm, amount: event.target.value })} />
                </label>
                <button type="submit">{editingIncomeId ? <Save size={18} /> : <Plus size={18} />}{editingIncomeId ? "Save income" : "Add income"}</button>
                {editingIncomeId && <button className="secondary-button" type="button" onClick={resetIncomeForm}><X size={18} />Cancel edit</button>}
              </form>}
              <Table
                headers={canWrite("income") ? ["No.", "Date", "Income Type", "Amount (Leones)", "Actions"] : ["No.", "Date", "Income Type", "Amount (Leones)"]}
                rows={incomeRecords.map((record, index) => ({
                  key: record.id,
                  cells: [index + 1, record.date, record.type, formatLeones(record.amount)],
                  actions: canWrite("income") && <RowActions onEdit={() => editIncome(record)} onDelete={() => setIncomeRecords((current) => current.filter((item) => item.id !== record.id))} />,
                }))}
                empty="No income recorded."
              />
            </Module>
          )}

          {activePage === "expenditure" && (
            <Module title="Expenditure Records" icon={<ReceiptText />}>
              {canWrite("expenditure") && <form className="finance-form" onSubmit={saveExpenditure}>
                <label>
                  Date
                  <input type="date" value={expenditureForm.date} onChange={(event) => setExpenditureForm({ ...expenditureForm, date: event.target.value })} />
                </label>
                <label>
                  Expenditure type
                  <input value={expenditureForm.type} onChange={(event) => setExpenditureForm({ ...expenditureForm, type: event.target.value })} placeholder="e.g. Feed purchase" />
                </label>
                <label>
                  Amount in Leones
                  <input type="number" min="1" step="0.01" value={expenditureForm.amount} onChange={(event) => setExpenditureForm({ ...expenditureForm, amount: event.target.value })} />
                </label>
                <button type="submit">{editingExpenditureId ? <Save size={18} /> : <Plus size={18} />}{editingExpenditureId ? "Save expenditure" : "Add expenditure"}</button>
                {editingExpenditureId && <button className="secondary-button" type="button" onClick={resetExpenditureForm}><X size={18} />Cancel edit</button>}
              </form>}
              <Table
                headers={canWrite("expenditure") ? ["No.", "Date", "Expenditure Type", "Amount (Leones)", "Actions"] : ["No.", "Date", "Expenditure Type", "Amount (Leones)"]}
                rows={expenditureRecords.map((record, index) => ({
                  key: record.id,
                  cells: [index + 1, record.date, record.type, formatLeones(record.amount)],
                  actions: canWrite("expenditure") && <RowActions onEdit={() => editExpenditure(record)} onDelete={() => setExpenditureRecords((current) => current.filter((item) => item.id !== record.id))} />,
                }))}
                empty="No expenditure recorded."
              />
            </Module>
          )}

          {activePage === "birds" && (
            <Module title="Bird Registration" icon={<Bird />}>
              {canWrite("birds") && <form className="form-grid" onSubmit={saveBatch}>
                <label>
                  Bird type
                  <select value={batchForm.type} onChange={(event) => setBatchForm({ ...batchForm, type: event.target.value })}>
                    {birdTypes.map((type) => <option key={type}>{type}</option>)}
                  </select>
                </label>
                <label>
                  Number of birds
                  <input type="number" min="1" value={batchForm.count} onChange={(event) => setBatchForm({ ...batchForm, count: event.target.value })} />
                </label>
                <label>
                  Date of arrival
                  <input type="date" value={batchForm.arrivalDate} onChange={(event) => setBatchForm({ ...batchForm, arrivalDate: event.target.value })} />
                </label>
                <label>
                  Age in weeks
                  <input type="number" min="0" value={batchForm.ageWeeks} onChange={(event) => setBatchForm({ ...batchForm, ageWeeks: event.target.value })} />
                </label>
                <button type="submit">{editingBatchId ? <Save size={18} /> : <Plus size={18} />}{editingBatchId ? "Save batch" : "Register batch"}</button>
                {editingBatchId && <button className="secondary-button" type="button" onClick={resetBatchForm}><X size={18} />Cancel edit</button>}
              </form>}
              <Table
                headers={canWrite("birds") ? ["Type", "Birds", "Arrival", "Age", "Actions"] : ["Type", "Birds", "Arrival", "Age"]}
                rows={batches.map((batch) => ({
                  key: batch.id,
                  cells: [batch.type, batch.count, batch.arrivalDate, `${batch.ageWeeks} weeks`],
                  actions: canWrite("birds") && <RowActions onEdit={() => editBatch(batch)} onDelete={() => setBatches((current) => current.filter((item) => item.id !== batch.id))} />,
                }))}
              />
            </Module>
          )}

          {activePage === "eggs" && (
            <Module title="Egg Production" icon={<Egg />}>
              {canWrite("eggs") && <form className="compact-form" onSubmit={saveEggRecord}>
                <label>
                  Date
                  <input type="date" value={eggForm.date} onChange={(event) => setEggForm({ ...eggForm, date: event.target.value })} />
                </label>
                <label>
                  Eggs produced
                  <input type="number" min="0" value={eggForm.eggs} onChange={(event) => setEggForm({ ...eggForm, eggs: event.target.value })} />
                </label>
                <button type="submit">{editingEggId ? <Save size={18} /> : <Plus size={18} />}{editingEggId ? "Save eggs" : "Add eggs"}</button>
                {editingEggId && <button className="secondary-button" type="button" onClick={resetEggForm}><X size={18} />Cancel edit</button>}
              </form>}
              {eggWarning && <p className="notice">{eggWarning}</p>}
              <Table
                headers={canWrite("eggs") ? ["Date", "Eggs", "Production", "Actions"] : ["Date", "Eggs", "Production"]}
                rows={eggRecords.map((record) => ({
                  key: record.id,
                  cells: [record.date, record.eggs, getProductionDisplay(record.eggs, totals.layersPresent)],
                  actions: canWrite("eggs") && <RowActions onEdit={() => editEggRecord(record)} onDelete={() => setEggRecords((current) => current.filter((item) => item.id !== record.id))} />,
                }))}
              />
            </Module>
          )}

          {activePage === "mortality" && (
            <Module title="Mortality Management" icon={<Skull />}>
              <div className="type-summary">
                {birdTypes.map((type) => (
                  <article key={type}>
                    <span>{type} available</span>
                    <strong>{(totals.byType[type] ?? 0).toLocaleString()}</strong>
                  </article>
                ))}
              </div>
              {canWrite("mortality") && <form className="compact-form" onSubmit={saveMortality}>
                <label>
                  Bird type
                  <select value={mortalityForm.type} onChange={(event) => setMortalityForm({ ...mortalityForm, type: event.target.value })}>
                    {birdTypes.map((type) => <option key={type}>{type}</option>)}
                  </select>
                </label>
                <label>
                  Date
                  <input type="date" value={mortalityForm.date} onChange={(event) => setMortalityForm({ ...mortalityForm, date: event.target.value })} />
                </label>
                <label>
                  Dead birds
                  <input type="number" min="1" value={mortalityForm.deaths} onChange={(event) => setMortalityForm({ ...mortalityForm, deaths: event.target.value })} />
                </label>
                <label className="wide">
                  Cause of death
                  <input value={mortalityForm.cause} onChange={(event) => setMortalityForm({ ...mortalityForm, cause: event.target.value })} placeholder="e.g. Heat stress" />
                </label>
                <button type="submit">{editingMortalityId ? <Save size={18} /> : <Plus size={18} />}{editingMortalityId ? "Save record" : "Record mortality"}</button>
                {editingMortalityId && <button className="secondary-button" type="button" onClick={resetMortalityForm}><X size={18} />Cancel edit</button>}
              </form>}
              {mortalityWarning && <p className="notice">{mortalityWarning}</p>}
              <Table
                headers={canWrite("mortality") ? ["Date", "Type", "Deaths", "Cause", "Actions"] : ["Date", "Type", "Deaths", "Cause"]}
                rows={mortalityRecords.map((record) => ({
                  key: record.id,
                  cells: [record.date, record.type ?? "Layers", record.deaths, record.cause],
                  actions: canWrite("mortality") && <RowActions onEdit={() => editMortality(record)} onDelete={() => setMortalityRecords((current) => current.filter((item) => item.id !== record.id))} />,
                }))}
                empty="No mortality recorded."
              />
            </Module>
          )}

          {activePage === "vaccines" && (
            <Module title="Vaccination Schedule" icon={<CalendarCheck />}>
              <div className="schedule-list">
                {vaccines.map((vaccine) => (
                  <button className={completedVaccines[vaccine.id] ? "schedule-item complete" : "schedule-item"} key={vaccine.id} type="button" onClick={() => toggleVaccine(vaccine.id)} disabled={!canWrite("vaccines")}>
                    <span>{vaccine.age}</span>
                    <strong>{vaccine.name}</strong>
                    <small>{vaccine.note}</small>
                    <Check size={18} />
                  </button>
                ))}
              </div>
            </Module>
          )}

          {activePage === "feeding" && (
            <Module title="Feeding Schedule" icon={<Wheat />}>
              <div className="feed-summary">
                <span>{feedPlan.birdType}</span>
                <strong>{formatKg(feedPlan.total)}</strong>
                <small>Total feed needed daily for {totals.available} birds at week {feedPlan.ageWeeks}</small>
              </div>
              <Table headers={["Time", "Quantity"]} rows={[["Morning", formatKg(feedPlan.morning)], ["Afternoon", formatKg(feedPlan.afternoon)], ["Evening", formatKg(feedPlan.evening)]]} />
            </Module>
          )}

          {activePage === "formula" && (
            <Module title="Feed Formula Guide" icon={<Sprout />}>
              {canWrite("formula") && <form className="formula-form" onSubmit={saveFormula}>
                <label>
                  Stage
                  <input value={formulaForm.stage} onChange={(event) => setFormulaForm({ ...formulaForm, stage: event.target.value })} placeholder="Starter Stage" />
                </label>
                <label>
                  Age range
                  <input value={formulaForm.age} onChange={(event) => setFormulaForm({ ...formulaForm, age: event.target.value })} placeholder="Week 0-6" />
                </label>
                <div className="ingredient-editor">
                  {formulaForm.ingredients.map((ingredient, index) => (
                    <div className="ingredient-row" key={index}>
                      <input aria-label="Ingredient name" value={ingredient.name} onChange={(event) => updateIngredient(index, "name", event.target.value)} placeholder="Ingredient" />
                      <input aria-label="Ingredient percentage" type="number" min="0" max="100" value={ingredient.percent} onChange={(event) => updateIngredient(index, "percent", event.target.value)} placeholder="%" />
                      <button className="icon-button danger" type="button" onClick={() => removeIngredientRow(index)} title="Remove ingredient" aria-label="Remove ingredient"><Trash2 size={16} /></button>
                    </div>
                  ))}
                  <button className="secondary-button" type="button" onClick={addIngredientRow}><Plus size={18} />Add ingredient</button>
                </div>
                <button type="submit">{editingFormulaId ? <Save size={18} /> : <Plus size={18} />}{editingFormulaId ? "Save formula" : "Add formula"}</button>
                {editingFormulaId && <button className="secondary-button" type="button" onClick={resetFormulaForm}><X size={18} />Cancel edit</button>}
              </form>}
              <div className="formula-grid">
                {formulas.map((formula) => (
                  <article className="formula-card" key={formula.id}>
                    <div className="card-heading">
                      <div>
                        <h3>{formula.stage}</h3>
                        <p>{formula.age}</p>
                      </div>
                      {canWrite("formula") && <RowActions onEdit={() => editFormula(formula)} onDelete={() => setFormulas((current) => current.filter((item) => item.id !== formula.id))} />}
                    </div>
                    {formula.ingredients.map(([ingredient, percent]) => (
                      <div className="ingredient" key={`${formula.id}-${ingredient}`}>
                        <span>{ingredient}</span>
                        <meter min="0" max="100" value={percent} />
                        <strong>{percent}%</strong>
                      </div>
                    ))}
                  </article>
                ))}
              </div>
            </Module>
          )}

          {activePage === "notes" && (
            <Module title="Poultry Farming Notes" icon={<BookOpen />}>
              {selectedNoteId ? (
                <NoteDetail note={notes.find((note) => note.id === selectedNoteId)} onBack={() => setSelectedNoteId(null)} />
              ) : (
                <div className="notes-grid">
                  {notes.map((note) => (
                    <button className="note" key={note.id} type="button" onClick={() => setSelectedNoteId(note.id)}>
                      <h3>{note.title}</h3>
                      <p>{note.body}</p>
                    </button>
                  ))}
                </div>
              )}
            </Module>
          )}

          {activePage === "access" && (
            <RoleAccessPage
              users={users}
              currentUser={currentUser}
              userForm={userForm}
              setUserForm={setUserForm}
              onSaveUser={saveUser}
              onChangeRole={changeUserRole}
              onRemoveUser={removeUser}
              notice={accessNotice}
            />
          )}
        </div>
      </section>
    </main>
  );
}

function emptyFormulaForm() {
  return {
    stage: "",
    age: "",
    ingredients: [
      { name: "Maize", percent: "" },
      { name: "", percent: "" },
    ],
  };
}

function getAvailableBirdsByType(batches, mortalityRecords) {
  return birdTypes.reduce((result, type) => {
    const registered = batches
      .filter((batch) => batch.type === type)
      .reduce((sum, batch) => sum + Number(batch.count), 0);
    const deaths = mortalityRecords
      .filter((record) => (record.type ?? "Layers") === type)
      .reduce((sum, record) => sum + Number(record.deaths), 0);

    result[type] = Math.max(registered - deaths, 0);
    return result;
  }, {});
}

function getDailyFeedGrams(type, ageWeeks) {
  if (type === "Broilers") {
    if (ageWeeks <= 2) return 35;
    if (ageWeeks <= 5) return 95;
    return 145;
  }
  if (type === "Noilers") {
    if (ageWeeks <= 4) return 45;
    if (ageWeeks <= 12) return 85;
    return 115;
  }
  if (ageWeeks <= 6) return 45;
  if (ageWeeks <= 17) return 80;
  return 120;
}

function getProductionDisplay(eggs, layersPresent) {
  if (!layersPresent) return "No layers registered";
  if (eggs > layersPresent) return "Cannot calculate: eggs exceed layers";
  return `${Math.round((eggs / layersPresent) * 100)}%`;
}

function formatKg(value) {
  return `${value.toFixed(1)} kg`;
}

function formatLeones(value) {
  const amount = Number(value) || 0;
  return `Le ${amount.toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
}

function buildFinancialSummary(incomeRecords, expenditureRecords) {
  return {
    totalIncome: sumAmounts(incomeRecords),
    totalExpenditure: sumAmounts(expenditureRecords),
    incomeTypeRankings: rankRecordsByType(incomeRecords),
    expenditureTypeRankings: rankRecordsByType(expenditureRecords),
  };
}

function sumAmounts(records) {
  return records.reduce((sum, record) => sum + (Number(record.amount) || 0), 0);
}

function rankRecordsByType(records) {
  const totalsByType = records.reduce((map, record) => {
    const label = record.type?.trim() || "Unspecified";
    const key = label.toLowerCase();
    const current = map.get(key) ?? { label, value: 0 };
    current.value += Number(record.amount) || 0;
    map.set(key, current);
    return map;
  }, new Map());

  return [...totalsByType.values()]
    .sort((first, second) => second.value - first.value)
    .map((item, index) => ({
      ...item,
      displayValue: formatLeones(item.value),
      detail: `${ordinal(index + 1)} highest`,
    }));
}

function ordinal(value) {
  const lastTwoDigits = value % 100;
  if (lastTwoDigits >= 11 && lastTwoDigits <= 13) return `${value}th`;
  const lastDigit = value % 10;
  if (lastDigit === 1) return `${value}st`;
  if (lastDigit === 2) return `${value}nd`;
  if (lastDigit === 3) return `${value}rd`;
  return `${value}th`;
}

function DashboardPage({ setActivePage, canAccess, canWrite, eggRecords, feedPlan, completedVaccines, financials }) {
  const completedCount = Object.values(completedVaccines).filter(Boolean).length;
  const shortcuts = [
    { page: "analysis", label: "View farm analysis", icon: BarChart3 },
    { page: "income", label: "Record income", icon: CircleDollarSign },
    { page: "expenditure", label: "Record expenditure", icon: ReceiptText },
    { page: "birds", label: "Register bird batches", icon: Bird },
    { page: "eggs", label: "Record daily eggs", icon: Egg },
    { page: "vaccines", label: "Check vaccines", icon: CalendarCheck },
    { page: "formula", label: "Manage feed formulas", icon: Sprout },
  ];

  const visibleShortcuts = shortcuts.filter((shortcut) => canAccess(shortcut.page));
  const canViewFinances = canAccess("income") || canAccess("expenditure");

  return (
    <section className="dashboard-grid">
      <section className="dashboard-hero">
        <div className="dashboard-hero-copy">
          <span className="hero-kicker"><span className="live-dot" /> FARM OVERVIEW</span>
          <h2>Healthy flocks.<br /><em>Better returns.</em></h2>
          <p>Your farm at a glance — production, flock health and daily operations in one place.</p>
          <button type="button" className="hero-action" onClick={() => setActivePage("analysis")}>
            Explore farm insights <BarChart3 size={17} />
          </button>
        </div>
        <div className="hero-photo-caption">
          <span className="caption-mark"><Bird size={16} /></span>
          <span><strong>Layer house</strong><small>ISA Brown &amp; White Layers</small></span>
        </div>
      </section>
      <div className="dashboard-card quick-actions-card">
        <div className="card-title-row"><div><span className="eyebrow">STAY PRODUCTIVE</span><h2>Quick actions</h2></div><span className="card-icon"><Plus size={18} /></span></div>
        <div className="shortcut-grid">
          {visibleShortcuts.map((shortcut) => {
            const Icon = shortcut.icon;
            return (
              <button key={shortcut.page} type="button" onClick={() => setActivePage(shortcut.page)}>
                <Icon size={20} />
                {canWrite(shortcut.page) ? shortcut.label : shortcut.label.replace("Record", "View").replace("Register", "View")}
              </button>
            );
          })}
        </div>
      </div>
      <div className="dashboard-card glance-card">
        <div className="card-title-row"><div><span className="eyebrow">DAILY SNAPSHOT</span><h2>Today at a glance</h2></div><span className="card-icon"><CalendarCheck size={18} /></span></div>
        <div className="glance-list">
          <p><span className="glance-icon egg-icon"><Egg size={17} /></span><span>Latest egg entry<small>Most recent recorded collection</small></span><strong>{(eggRecords[0]?.eggs ?? 0).toLocaleString()} eggs</strong></p>
          <p><span className="glance-icon feed-icon"><Wheat size={17} /></span><span>Daily feed estimate<small>Calculated flock requirement</small></span><strong>{formatKg(feedPlan.total)}</strong></p>
          <p><span className="glance-icon vaccine-icon"><ShieldCheck size={17} /></span><span>Vaccines completed<small>Schedule progress</small></span><strong>{completedCount}</strong></p>
        </div>
        {canViewFinances && <>
          <p>Total income: {formatLeones(financials.totalIncome)}</p>
          <p>Total expenditures: {formatLeones(financials.totalExpenditure)}</p>
        </>}
      </div>
    </section>
  );
}

function RoleAccessPage({ users, currentUser, userForm, setUserForm, onSaveUser, onChangeRole, onRemoveUser, notice }) {
  return (
    <Module title="Role Access" icon={<ShieldCheck />}>
      <div className="access-intro">
        <div>
          <span className="eyebrow">Permission control</span>
          <h3>Manage who can see and update farm data</h3>
          <p>Each person receives a role with only the pages and actions needed for their work.</p>
        </div>
        <span className="role-badge">Administrator access</span>
      </div>

      <div className="role-grid">
        {roleDefinitions.map((role) => (
          <article className="role-card" key={role.id}>
            <div className="card-heading">
              <h3>{role.label}</h3>
              <span>{role.pages.length} pages</span>
            </div>
            <p>{role.description}</p>
            <strong>Can update</strong>
            <small>{role.write.length ? role.write.map((pageId) => pages.find((page) => page.id === pageId)?.label).join(", ") : "View-only access"}</small>
          </article>
        ))}
      </div>

      <section className="user-access">
        <div className="section-heading">
          <div>
            <h3>Team access</h3>
            <p>Add team members and assign their level of access.</p>
          </div>
          <span>{users.length} users</span>
        </div>
        <form className="user-form" onSubmit={onSaveUser}>
          <label>
            Team member name
            <input value={userForm.name} onChange={(event) => setUserForm({ ...userForm, name: event.target.value })} placeholder="e.g. Mariama Conteh" />
          </label>
          <label>
            Role
            <select value={userForm.role} onChange={(event) => setUserForm({ ...userForm, role: event.target.value })}>
              {roleDefinitions.map((role) => <option key={role.id} value={role.id}>{role.label}</option>)}
            </select>
          </label>
          <button type="submit"><Plus size={18} />Add team member</button>
        </form>
        {notice && <p className="access-notice">{notice}</p>}
        <Table
          headers={["Team member", "Assigned role", "Access summary", "Actions"]}
          rows={users.map((user) => {
            const role = getRole(user.role);
            const isOnlyAdministrator = user.role === "administrator" && users.filter((item) => item.role === "administrator").length === 1;
            return {
              key: user.id,
              cells: [
                <div className="team-member" key={`${user.id}-name`}><UserRound size={17} /><span>{user.name}{user.id === currentUser.id && <small>Active user</small>}</span></div>,
                <select key={`${user.id}-role`} value={user.role} onChange={(event) => onChangeRole(user.id, event.target.value)} aria-label={`${user.name}'s role`}>
                  {roleDefinitions.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
                </select>,
                <span key={`${user.id}-access`} className="access-summary">{role.write.length ? `${role.write.length} update areas` : "View-only"}</span>,
              ],
              actions: <button className="icon-button danger" type="button" onClick={() => onRemoveUser(user.id)} disabled={user.id === currentUser.id || isOnlyAdministrator} title={user.id === currentUser.id ? "You cannot remove the active user" : isOnlyAdministrator ? "Keep at least one administrator" : "Remove team member"} aria-label={`Remove ${user.name}`}><Trash2 size={16} /></button>,
            };
          })}
          empty="No team members have been added."
        />
      </section>
    </Module>
  );
}

function buildAnalysis({ batches, eggRecords, mortalityRecords, completedVaccines, totals, feedPlan, financials }) {
  const validEggRecords = eggRecords.filter((record) => totals.layersPresent && Number(record.eggs) <= totals.layersPresent);
  const averageProduction = validEggRecords.length
    ? Math.round(validEggRecords.reduce((sum, record) => sum + (Number(record.eggs) / totals.layersPresent) * 100, 0) / validEggRecords.length)
    : 0;
  const mortalityRate = totals.registered ? Number(((totals.deaths / totals.registered) * 100).toFixed(1)) : 0;
  const vaccineCompletion = Math.round((Object.values(completedVaccines).filter(Boolean).length / vaccines.length) * 100);
  const birdTypeTotals = birdTypes.map((type) => ({ label: type, value: totals.byType[type] ?? 0 }));
  const eggBars = [...eggRecords]
    .slice(0, 7)
    .reverse()
    .map((record) => {
      const eggs = Number(record.eggs);
      const percent = totals.layersPresent && eggs <= totals.layersPresent ? Math.round((eggs / totals.layersPresent) * 100) : 0;
      return {
        label: shortDate(record.date),
        value: percent,
        detail: eggs > totals.layersPresent ? "Invalid entry" : `${eggs} eggs`,
        status: getProductionStatus(percent),
      };
    });
  const causeMap = mortalityRecords.reduce((map, record) => {
    map[record.cause] = (map[record.cause] ?? 0) + Number(record.deaths);
    return map;
  }, {});
  const mortalityBars = Object.entries(causeMap).map(([label, value]) => ({ label, value }));

  return {
    cards: [
      {
        label: "Egg production",
        value: `${averageProduction}%`,
        status: getProductionStatus(averageProduction),
        note: averageProduction >= 80 ? "Good production level" : averageProduction >= 50 ? "Production needs attention" : "Low production level",
      },
      {
        label: "Mortality rate",
        value: `${mortalityRate}%`,
        status: mortalityRate <= 2 ? "good" : mortalityRate <= 5 ? "warning" : "danger",
        note: mortalityRate <= 2 ? "Good survival level" : mortalityRate <= 5 ? "Monitor health closely" : "High mortality risk",
      },
      {
        label: "Vaccines completed",
        value: `${vaccineCompletion}%`,
        status: vaccineCompletion >= 80 ? "good" : vaccineCompletion >= 50 ? "warning" : "danger",
        note: vaccineCompletion >= 80 ? "Schedule is mostly complete" : "Some vaccine tasks remain",
      },
      {
        label: "Daily feed need",
        value: formatKg(feedPlan.total),
        status: feedPlan.total > 0 ? "good" : "danger",
        note: feedPlan.total > 0 ? "Calculated from available birds" : "Register birds to calculate feed",
      },
      {
        label: "Total income",
        value: formatLeones(financials.totalIncome),
        status: financials.totalIncome > 0 ? "good" : "warning",
        note: "Income generated in Leones",
      },
      {
        label: "Total expenditures",
        value: formatLeones(financials.totalExpenditure),
        status: financials.totalExpenditure > financials.totalIncome && financials.totalIncome > 0 ? "danger" : financials.totalExpenditure > 0 ? "warning" : "good",
        note: "Recorded farm spending in Leones",
      },
    ],
    eggBars,
    birdTypeTotals,
    mortalityBars,
    incomeTypeRankings: financials.incomeTypeRankings,
    expenditureTypeRankings: financials.expenditureTypeRankings,
  };
}

function AnalysisPage({ analysis }) {
  return (
    <Module title="Data Analysis" icon={<BarChart3 />}>
      <div className="analysis-cards">
        {analysis.cards.map((card) => (
          <article className={`analysis-card ${card.status}`} key={card.label}>
            <span>{card.label}</span>
            <strong>{card.value}</strong>
            <p>{card.note}</p>
          </article>
        ))}
      </div>

      <div className="chart-grid">
        <ChartPanel title="Egg Production Percentage" empty="No valid egg production records yet.">
          <BarChart bars={analysis.eggBars} maxValue={100} suffix="%" />
        </ChartPanel>
        <ChartPanel title="Birds by Type" empty="No bird batches registered yet.">
          <BarChart bars={analysis.birdTypeTotals} />
        </ChartPanel>
        <ChartPanel title="Mortality by Cause" empty="No mortality records yet.">
          <BarChart bars={analysis.mortalityBars} tone="danger" />
        </ChartPanel>
        <ChartPanel title="Income Types Ranked by Amount" empty="No income records yet.">
          <BarChart bars={analysis.incomeTypeRankings} tone="good" />
        </ChartPanel>
        <ChartPanel title="Expenditure Types Ranked by Amount" empty="No expenditure records yet.">
          <BarChart bars={analysis.expenditureTypeRankings} tone="warning" />
        </ChartPanel>
      </div>
    </Module>
  );
}

function ChartPanel({ title, empty, children }) {
  const hasData = React.Children.toArray(children).some((child) => child?.props?.bars?.length);
  return (
    <section className="chart-panel">
      <h3>{title}</h3>
      {hasData ? children : <p className="chart-empty">{empty}</p>}
    </section>
  );
}

function BarChart({ bars, maxValue, suffix = "", tone }) {
  const maximum = maxValue ?? Math.max(...bars.map((bar) => Number(bar.value)), 1);

  return (
    <div className="bar-chart">
      {bars.map((bar) => {
        const value = Number(bar.value);
        const width = maximum ? Math.min((value / maximum) * 100, 100) : 0;
        const status = tone ?? bar.status ?? "good";
        const displayValue = bar.displayValue ?? `${value}${suffix}`;
        return (
          <div className="bar-row" key={bar.label}>
            <div className="bar-label">
              <span>{bar.label}</span>
              <strong>{displayValue}</strong>
            </div>
            <div className="bar-track" aria-label={`${bar.label}: ${displayValue}`}>
              <span className={`bar-fill ${status}`} style={{ width: `${width}%` }} />
            </div>
            {bar.detail && <small>{bar.detail}</small>}
          </div>
        );
      })}
    </div>
  );
}

function getProductionStatus(percent) {
  if (percent >= 80) return "good";
  if (percent >= 50) return "warning";
  return "danger";
}

function shortDate(value) {
  if (!value) return "No date";
  return new Date(value).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

function Metric({ label, value, tone }) {
  return (
    <article className={tone === "good" ? "metric good" : "metric"}>
      <span>{label}</span>
      <strong>{value.toLocaleString()}</strong>
    </article>
  );
}

function Module({ title, icon, children }) {
  return (
    <section className="module">
      <header>
        {React.cloneElement(icon, { size: 22, "aria-hidden": true })}
        <h2>{title}</h2>
      </header>
      {children}
    </section>
  );
}

function Table({ headers, rows, empty = "No records yet." }) {
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>{headers.map((header) => <th key={header}>{header}</th>)}</tr>
        </thead>
        <tbody>
          {rows.length ? (
            rows.map((row, index) => (
              <tr key={row.key ?? `${row.join("-")}-${index}`}>
                {(row.cells ?? row).map((cell, cellIndex) => <td key={`${cell}-${cellIndex}`}>{cell}</td>)}
                {row.actions && <td>{row.actions}</td>}
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan={headers.length} className="empty">{empty}</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

function RowActions({ onEdit, onDelete }) {
  return (
    <div className="row-actions">
      <button type="button" onClick={onEdit} aria-label="Edit record" title="Edit record">
        <Pencil size={16} />
      </button>
      <button className="danger" type="button" onClick={onDelete} aria-label="Delete record" title="Delete record">
        <Trash2 size={16} />
      </button>
    </div>
  );
}

function NoteDetail({ note, onBack }) {
  if (!note) return null;
  return (
    <article className="note-detail">
      <button className="secondary-button" type="button" onClick={onBack}>
        <ArrowLeft size={18} />Back to notes
      </button>
      <h3>{note.title}</h3>
      <p>{note.body}</p>
    </article>
  );
}

createRoot(document.getElementById("root")).render(<App />);
