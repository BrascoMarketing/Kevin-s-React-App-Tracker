import { formatDuration, weekdays } from "./conditioning.js";
import { parseCountdownDate } from "./countdown.js";

export const measurementLabels = {
  reps: "Repetitions",
  time: "Completion time",
  percentile: "Percentile",
};

const defaults = {
  day: "Thursday",
  exercises: [
    ["pushups", "Push-ups (60 sec)", "reps", 40],
    ["situps", "Sit-ups (60 sec)", "reps", 40],
    ["pullups", "Strict pull-ups", "reps", 10],
    ["ruck", "2.15-mile ruck (16 lbs)", "time", 2100],
    ["swim", "100-meter swim", "time", 120],
    ["row", "4-minute Concept2 row", "percentile", 85],
    ["cable-row", "Cable Row Endurance (4 minutes)", "reps", null],
  ].map(([id, name, type, goal]) => ({
    id, name, type, goal, direction: type === "time" ? "lower" : "higher",
    archived: false, enabled: id !== "swim" && id !== "row", rowing: id === "row",
    resistance: id === "cable-row", duration: id === "cable-row" || id === "row" ? 240 : null,
  })),
  records: [
    { id: "initial-pullups", exerciseId: "pullups", date: "2026-12-08", type: "reps", value: 4, notes: "" },
    { id: "initial-ruck", exerciseId: "ruck", date: "2026-12-06", type: "time", value: 2340, notes: "" },
  ],
};

export function loadAssessments() {
  const saved = localStorage.getItem("assessments");
  return saved === null ? defaults : JSON.parse(saved);
}

export function localDateString(date = new Date()) {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map((part, index) => String(part).padStart(index === 0 ? 4 : 2, "0")).join("-");
}

export function validResult(type, value) {
  if (!Number.isFinite(value) || value < 0) return false;
  if (type === "percentile") return value <= 100;
  return Number.isSafeInteger(value) && (type === "reps" || (type === "time" && value > 0));
}

const validId = (id) => typeof id === "string" && id.trim().length > 0;
const uniqueIds = (items) => new Set(items.map((item) => item?.id)).size === items.length;
const optionalMetric = (value) => value === undefined || (Number.isFinite(value) && value >= 0);

export const availableAssessments = (exercises) => exercises.filter((exercise) => exercise.enabled && !exercise.archived);

export function validAssessments(data) {
  if (!data || !(data.day === "" || weekdays.includes(data.day)) ||
      !Array.isArray(data.exercises) || !Array.isArray(data.records) ||
      !uniqueIds(data.exercises) || !uniqueIds(data.records)) return false;

  if (!data.exercises.every((exercise) => exercise && validId(exercise.id) &&
      typeof exercise.name === "string" && exercise.name.trim() &&
      Object.hasOwn(measurementLabels, exercise.type) &&
      (exercise.goal === null || validResult(exercise.type, exercise.goal)) && ["higher", "lower"].includes(exercise.direction) &&
      typeof exercise.archived === "boolean" && typeof exercise.rowing === "boolean" &&
      typeof exercise.enabled === "boolean" && typeof exercise.resistance === "boolean" &&
      (exercise.duration === null || validResult("time", exercise.duration)))) return false;

  const ids = new Set(data.exercises.map((exercise) => exercise.id));
  return data.records.every((record) => record && validId(record.id) && ids.has(record.exerciseId) &&
    parseCountdownDate(record.date) && validResult(record.type, record.value) &&
    typeof record.notes === "string" && optionalMetric(record.distance) && optionalMetric(record.watts) &&
    optionalMetric(record.resistance) && (record.duration === undefined || validResult("time", record.duration)));
}

export function formatResult(type, value) {
  if (type === "time") return formatDuration(value);
  if (type === "percentile") return `${value}%`;
  return String(value);
}

export function assessmentStats(exercise, records, resistance) {
  if (exercise.resistance !== (resistance !== undefined)) return null;

  const ordered = records.filter((record) => record.exerciseId === exercise.id &&
    record.type === exercise.type && record.resistance === resistance &&
    (record.duration ?? null) === exercise.duration && parseCountdownDate(record.date) && validResult(record.type, record.value))
    .sort((a, b) => a.date.localeCompare(b.date));
  if (!ordered.length) return null;

  const baseline = ordered[0].value;
  const latest = ordered.at(-1).value;
  const lower = exercise.direction === "lower";
  const best = ordered.reduce((value, record) => lower ? Math.min(value, record.value) : Math.max(value, record.value), baseline);
  const reached = exercise.goal !== null && (lower ? latest <= exercise.goal : latest >= exercise.goal);
  const ratio = exercise.goal === null ? null : reached ? 1 : lower ? exercise.goal / latest : latest / exercise.goal;
  return { baseline, latest, best, change: latest - baseline, progress: ratio === null ? null : Math.floor(ratio * 100), reached };
}
