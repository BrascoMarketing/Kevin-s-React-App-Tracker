import { parseCountdownDate } from "./countdown.js";

// https://c25k.com/c25k_plan/ — each workout starts with a brisk five-minute walk.
// Intervals alternate jogging and walking, in seconds. The first two weeks
// have a 20-minute time limit, including a shortened final walk in week 2.
function sameWeek(workout) {
  return [workout, workout, workout];
}

export const runningPlan = [
  sameWeek({ intervals: [60, 90], minutes: 20 }),
  sameWeek({ intervals: [90, 120], minutes: 20 }),
  sameWeek({ intervals: [90, 90, 180, 180], repeats: 2 }),
  sameWeek({ intervals: [180, 90, 300, 150, 180, 90, 300] }),
  [
    { intervals: [300, 180, 300, 180, 300] },
    { intervals: [480, 300, 480] },
    { intervals: [1200] },
  ],
  [
    { intervals: [300, 180, 480, 180, 300] },
    { intervals: [600, 180, 600] },
    { intervals: [1500] },
  ],
  sameWeek({ intervals: [1500] }),
  sameWeek({ intervals: [1680] }),
  sameWeek({ intervals: [1800] }),
].flat();

export function workoutLabel(index) {
  return `Week ${Math.floor(index / 3) + 1} · Workout ${index % 3 + 1}`;
}

// Entries are in program order. A null prefix represents workouts finished
// before the user started tracking, without inventing completion dates.
export function validRunProgress(progress) {
  if (!Array.isArray(progress) || progress.length > runningPlan.length) return false;
  return progress.every((date, index) => date === null
    ? index === 0 || progress[index - 1] === null
    : Boolean(parseCountdownDate(date)));
}

export function loadRunProgress() {
  try {
    const progress = JSON.parse(localStorage.getItem("couchTo5k") ?? "[]");
    return validRunProgress(progress) ? progress : null;
  } catch {
    return null;
  }
}
