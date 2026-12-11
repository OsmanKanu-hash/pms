// Inserts the starting data: the first administrator, the vaccine schedule and
// the default feed formulas. Safe to run more than once. Run with "npm run seed".
import { closePool, query, withTransaction } from "../src/config/db.js";
import { hashPassword } from "../src/utils/password.js";

const BIRD_TYPES = ["Broilers", "Layers", "Noilers"];

// The same schedule is seeded for every bird type, as in the original app.
// Have a vet trim the Broilers list: broilers are sold before the later doses.
const VACCINES = [
  { days: 1, label: "Day 1", name: "Marek's Disease", note: "Give at hatchery by subcutaneous injection before chicks mix with older birds." },
  { days: 1, label: "Day 1", name: "Newcastle + Infectious Bronchitis", note: "Hatchery spray or eye drop where available; confirm product label and local need." },
  { days: 7, label: "Day 7", name: "Newcastle Disease", note: "Administer by eye drop or clean drinking water after withholding water briefly." },
  { days: 10, label: "Day 10", name: "Gumboro / IBD 1", note: "First infectious bursal disease dose, commonly given through drinking water." },
  { days: 14, label: "Day 14", name: "Newcastle Booster", note: "Repeat Newcastle protection by eye drop or drinking water." },
  { days: 21, label: "Day 21", name: "Gumboro / IBD 2", note: "Second IBD dose for stronger early protection; use only clean, chlorine-free water." },
  { days: 28, label: "Week 4", name: "Newcastle Lasota", note: "Booster dose before the grower period; eye drop, spray, or drinking water." },
  { days: 35, label: "Week 5", name: "Fowl Pox", note: "Wing-web stab method; check take after 7-10 days." },
  { days: 56, label: "Week 8", name: "Newcastle + Infectious Bronchitis", note: "Grower booster through drinking water or coarse spray." },
  { days: 112, label: "Week 16", name: "Pre-Lay ND + IB Killed Vaccine", note: "Inject subcutaneously or intramuscularly according to manufacturer directions." },
  { days: 133, label: "Week 19", name: "Newcastle Pre-Lay Booster", note: "Final pre-lay booster before production; repeat later based on farm program." },
];

const FORMULAS = [
  { stage: "Starter Stage", age: "Week 0-6", ingredients: [["Maize", 50], ["Rice Bran", 15], ["Fish Meal", 12], ["Concentrate", 18], ["Limestone", 5]] },
  { stage: "Grower Stage", age: "Week 7-17", ingredients: [["Maize", 52], ["Rice Bran", 22], ["Fish Meal", 8], ["Concentrate", 14], ["Limestone", 4]] },
  { stage: "Layer Stage", age: "Week 18+", ingredients: [["Maize", 50], ["Rice Bran", 20], ["Fish Meal", 10], ["Concentrate", 15], ["Limestone", 5]] },
];

async function seedAdmin() {
  const name = process.env.SEED_ADMIN_NAME;
  const email = process.env.SEED_ADMIN_EMAIL;
  const password = process.env.SEED_ADMIN_PASSWORD;
  if (!name || !email || !password) {
    throw new Error("Set SEED_ADMIN_NAME, SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD in server/.env.");
  }
  const existing = await query("select 1 from users where role = 'administrator' limit 1");
  if (existing.rowCount) {
    console.log("Administrator already exists: skipped.");
    return;
  }
  await query(
    "insert into users (name, email, password_hash, role) values ($1, $2, $3, 'administrator')",
    [name, email, await hashPassword(password)],
  );
  console.log(`Administrator created: ${email}`);
}

async function seedVaccines() {
  let inserted = 0;
  for (const birdType of BIRD_TYPES) {
    for (const vaccine of VACCINES) {
      const result = await query(
        `insert into vaccine_schedule (bird_type, due_age_days, age_label, name, note)
         values ($1, $2, $3, $4, $5)
         on conflict (bird_type, due_age_days, name) do nothing`,
        [birdType, vaccine.days, vaccine.label, vaccine.name, vaccine.note],
      );
      inserted += result.rowCount;
    }
  }
  console.log(`Vaccine schedule: ${inserted} row(s) added.`);
}

async function seedFormulas() {
  const existing = await query("select 1 from feed_formulas limit 1");
  if (existing.rowCount) {
    console.log("Feed formulas already exist: skipped.");
    return;
  }
  await withTransaction(async (client) => {
    for (const formula of FORMULAS) {
      const { rows } = await client.query(
        "insert into feed_formulas (stage, age_range) values ($1, $2) returning id",
        [formula.stage, formula.age],
      );
      for (const [index, [name, percent]] of formula.ingredients.entries()) {
        await client.query(
          "insert into formula_ingredients (formula_id, name, percent, sort_order) values ($1, $2, $3, $4)",
          [rows[0].id, name, percent, index],
        );
      }
    }
  });
  console.log(`Feed formulas: ${FORMULAS.length} added.`);
}

async function main() {
  await seedAdmin();
  await seedVaccines();
  await seedFormulas();
}

main()
  .catch((error) => {
    console.error("Seed failed:", error.message);
    process.exitCode = 1;
  })
  .finally(closePool);
