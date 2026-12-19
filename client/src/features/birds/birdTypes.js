// One colour per bird type, used for badges and charts wherever types appear,
// so a type is recognisable at a glance across the app.
export const birdTypeColor = {
  Layers: "var(--brand-500)",
  Broilers: "var(--amber-500)",
  Noilers: "var(--blue-500)",
};

export function colorForBirdType(type) {
  return birdTypeColor[type] ?? "var(--neutral-400)";
}
