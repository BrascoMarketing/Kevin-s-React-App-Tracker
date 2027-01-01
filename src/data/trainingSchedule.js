import { weekdays } from "../utils/conditioning.js";

// Seed the activities previously shown on the dashboard. HIIT already has
// saved weekdays in conditioning.days, shared with the workout timers.
export const originalActivities = {
  Sunday: { run: true, mobility: true },
  Tuesday: { run: true, coreRounds: 2 },
  Thursday: { run: true, coreRounds: 3 },
  Saturday: { coreRounds: 2 },
};

export const maxCoreRounds = 10;
export const activityOptions = [
  { key: "run", label: "Couch to 5K" },
  { key: "hiit", label: "HIIT" },
  { key: "coreRounds", label: "Core Circuit" },
  { key: "mobility", label: "Recovery / Mobility" },
];

export function hasExtras(plan) {
  return activityOptions.some(({ key }) => plan[key]);
}

const isObject = value => value !== null && typeof value === "object" && !Array.isArray(value);

export function validWeeklyActivities(value) {
  return isObject(value) && Object.entries(value).every(([day, activities]) =>
    weekdays.includes(day) && isObject(activities) &&
    Object.entries(activities).every(([key, setting]) => key === "coreRounds"
      ? Number.isInteger(setting) && setting >= 0 && setting <= maxCoreRounds
      : (key === "run" || key === "mobility") && typeof setting === "boolean"));
}

export function loadWeeklyActivities(storage = localStorage) {
  const saved = storage.getItem("weeklyActivities");
  if (saved === null) {
    const existing = ["weeklySchedule", "categoryOrder", "couchTo5k", "exerciseLogs"]
      .some(key => storage.getItem(key) !== null);
    return existing ? originalActivities : {};
  }
  try {
    const activities = JSON.parse(saved);
    if (validWeeklyActivities(activities)) return activities;
  } catch {
    // Keep primary workouts and history available if these preferences are damaged.
  }
  return {};
}

export function trainingWeek(schedule, activities, hiitDays) {
  return weekdays.map(day => ({
    day,
    primary: schedule[day] || "Rest",
    run: activities[day]?.run ?? false,
    hiit: Boolean(hiitDays[day]),
    coreRounds: activities[day]?.coreRounds ?? 0,
    mobility: activities[day]?.mobility ?? false,
  }));
}

// Nominal gaps between weekdays, including the return to the first run next week.
export function runSpacing(week) {
  const runs = week.filter(entry => entry.run);
  return runs.map(({ day }, index) => {
    const next = runs[(index + 1) % runs.length].day;
    const days = (weekdays.indexOf(next) - weekdays.indexOf(day) + 7) % 7 || 7;
    return { day, next, hours: days * 24 };
  });
}
