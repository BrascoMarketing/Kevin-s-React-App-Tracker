export const DEFAULT_TITLE = "Fitness Tracker";
export const PROFILE_KEY = "trackerProfile";
export const profileLimits = { displayName: 60, title: 64, subtitle: 96 };

const defaultProfile = { displayName: "", title: DEFAULT_TITLE, subtitle: "" };
const originalProfile = {
  displayName: "Kevin Adams",
  title: "Operation Second Chapter",
  subtitle: "Physical Readiness",
};

export function normalizeProfile(value) {
  for (const [field, limit] of Object.entries(profileLimits)) {
    const text = value?.[field];
    if (typeof text !== "string" || text.length > limit || /[\r\n]/.test(text)) {
      throw new Error("Invalid tracker profile");
    }
  }
  return {
    displayName: value.displayName.trim(),
    title: value.title.trim() || DEFAULT_TITLE,
    subtitle: value.subtitle.trim(),
  };
}

export function loadProfile(storage = localStorage) {
  const saved = storage.getItem(PROFILE_KEY);
  if (saved !== null) {
    try {
      return normalizeProfile(JSON.parse(saved));
    } catch {
      return defaultProfile;
    }
  }
  // Earlier versions saved the library and schedule but had no profile setting.
  const existing = ["categoryOrder", "exerciseLogs", "weeklySchedule", "kickoff", "userBodyWeight"]
    .some(key => storage.getItem(key) !== null);
  return existing ? originalProfile : defaultProfile;
}

export function profileInitials(name) {
  const words = name.trim().split(/\s+/);
  const first = Array.from(words[0])[0] ?? "";
  const last = words.length > 1 ? Array.from(words.at(-1))[0] : "";
  return (first + last).toUpperCase();
}
