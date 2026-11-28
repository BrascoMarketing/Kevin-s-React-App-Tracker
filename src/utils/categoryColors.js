const defaultCategoryColors = {
  Pull: "#10b981",
  "Pull Day 1": "#10b981",
  "Pull Day 2": "#10b981",
  Push: "#ff6467",
  "Push Day 1": "#ff6467",
  "Push Day 2": "#ff6467",
  Legs: "#3b82f6",
  Arms: "#3b82f6",
  Freestyle: "#f59e0b",
};

export function getCategoryColor(name, color) {
  if (typeof color === "string" && /^#[0-9a-f]{6}$/i.test(color)) {
    return color.toLowerCase();
  }
  return Object.hasOwn(defaultCategoryColors, name) ? defaultCategoryColors[name] : "#6b7280";
}
