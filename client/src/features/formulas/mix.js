// Helpers for a feed formula's ingredient mix.

// Sum of the percentages typed so far, to two decimal places.
export function ingredientTotal(ingredients) {
  const total = ingredients.reduce((sum, item) => sum + (Number(item.percent) || 0), 0);
  return Math.round(total * 100) / 100;
}

// Rows the user has started filling in; completely blank rows are ignored.
export function filledIngredients(ingredients) {
  return ingredients.filter((item) => item.name.trim() || item.percent !== "");
}

// One colour per ingredient, in order, for the composition bar and its key.
const COLORS = [
  "var(--brand-700)", "var(--amber-500)", "var(--blue-500)", "var(--brand-400)",
  "var(--amber-700)", "var(--blue-200)", "var(--brand-200)", "var(--neutral-400)",
];
export const ingredientColor = (index) => COLORS[index % COLORS.length];
