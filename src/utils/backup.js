import { loadConditioning, loadConditioningLogs } from "./conditioning.js";
import { localDateString } from "./assessments.js";
import { dayKey } from "./reports.js";
import { loadWeeklyActivities } from "../data/trainingSchedule.js";

export function fullBackup(kickoff, countdownDate, assessments, profile) {
  const load = (key, fallback) => JSON.parse(localStorage.getItem(key) || fallback);
  return {
    exercises: load("exercises", "{}"),
    categoryOrder: load("categoryOrder", "{}"),
    weeklySchedule: load("weeklySchedule", "{}"),
    exerciseCategories: load("exerciseCategories", "[]"),
    exerciseLogs: load("exerciseLogs", "[]"),
    userBodyWeight: localStorage.getItem("userBodyWeight") || "",
    countdownDate, kickoff, conditioning: loadConditioning(),
    conditioningLogs: loadConditioningLogs(), assessments,
    couchTo5k: load("couchTo5k", "[]"),
    profile,
    weeklyActivities: loadWeeklyActivities(),
  };
}

// Annual snapshots are deliberately incompatible with full restores.
export function annualArchive(data, year) {
  const inYear = log => dayKey(log.date).startsWith(year + "-");
  return {
    kind: "annual-report", year, kickoff: data.kickoff,
    workouts: data.exerciseLogs.filter(inYear),
    conditioningSessions: data.conditioningLogs.filter(inYear),
    assessmentEvents: data.assessments.exercises,
    assessmentResults: data.assessments.records.filter(inYear),
  };
}

export function downloadJson(data, name) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name + "-" + localDateString().replaceAll("-", "") + ".json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}

export function storageKiB() {
  let chars = 0;
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    chars += key.length + (localStorage.getItem(key) ?? "").length;
  }
  return Math.ceil(chars * 2 / 1024);
}
