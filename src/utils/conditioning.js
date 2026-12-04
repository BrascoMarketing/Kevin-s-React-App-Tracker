export const defaultConditioning = {
  exercises: ["Jumping jacks", "Mountain climbers", "Dumbbell swings", "Shadow boxing"],
  work: 30,
  recovery: 30,
  rounds: 2,
  days: {},
  burpeeEnabled: false,
  burpeeMode: "timed",
  burpeeSeconds: 60,
  burpeeTarget: 20,
};

export const weekdays = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export const conditioningLimits = {
  work: [1, 3600],
  recovery: [0, 3600],
  rounds: [1, 50],
  burpeeSeconds: [1, 3600],
  burpeeTarget: [1, 10000],
};

const inRange = (value, min, max) => Number.isInteger(value) && value >= min && value <= max;
const isObject = (value) => value && typeof value === "object" && !Array.isArray(value);

export function validConditioning(settings) {
  return isObject(settings) &&
    Array.isArray(settings.exercises) && settings.exercises.length > 0 && settings.exercises.length <= 50 &&
    settings.exercises.every((name) => typeof name === "string" && name.trim()) &&
    Object.entries(conditioningLimits).every(([key, limits]) => inRange(settings[key], ...limits)) &&
    isObject(settings.days) && Object.entries(settings.days).every(([day, value]) =>
      weekdays.includes(day) && typeof value === "boolean") &&
    typeof settings.burpeeEnabled === "boolean" && ["timed", "target"].includes(settings.burpeeMode);
}

export function buildCircuit(settings) {
  const intervals = [];
  let end = 0;
  for (let round = 1; round <= settings.rounds; round++) {
    settings.exercises.forEach((exercise, index) => {
      end += settings.work * 1000;
      intervals.push({ exercise, round, end, work: true });
      const isLast = index === settings.exercises.length - 1;
      if (settings.recovery && (!isLast || round < settings.rounds)) {
        end += settings.recovery * 1000;
        intervals.push({ exercise, round, end, work: false });
      }
    });
  }
  return intervals;
}

export function formatDuration(seconds) {
  const minutes = Math.floor(seconds / 60);
  return `${minutes}:${String(seconds % 60).padStart(2, "0")}`;
}

export function loadConditioning() {
  return JSON.parse(localStorage.getItem("conditioning") || "null") ?? defaultConditioning;
}

export function loadConditioningLogs() {
  return JSON.parse(localStorage.getItem("conditioningLogs") || "[]");
}

export function saveConditioningResult(record) {
  const logs = loadConditioningLogs();
  if (logs.some((log) => log.id === record.id)) return logs;
  const updated = [...logs, record];
  localStorage.setItem("conditioningLogs", JSON.stringify(updated));
  return updated;
}

export function validConditioningLogs(logs) {
  return Array.isArray(logs) && new Set(logs.map((log) => log?.id)).size === logs.length &&
    logs.every((log) => isObject(log) && typeof log.id === "string" && log.id &&
      inRange(log.date, 0, 8.64e15) && inRange(log.seconds, 0, Number.MAX_SAFE_INTEGER) &&
      (log.kind === "hiit"
        ? inRange(log.rounds, 0, log.plannedRounds) && inRange(log.plannedRounds, ...conditioningLimits.rounds) &&
          typeof log.completed === "boolean" && (!log.completed || log.rounds === log.plannedRounds) &&
          Array.isArray(log.exercises) && log.exercises.length > 0 &&
          log.exercises.every((name) => typeof name === "string" && name.trim()) &&
          inRange(log.work, ...conditioningLimits.work) && inRange(log.recovery, ...conditioningLimits.recovery)
        : log.kind === "burpee" && inRange(log.reps, 0, 10000) &&
          (log.mode === "timed"
            ? inRange(log.goal, ...conditioningLimits.burpeeSeconds) && log.seconds <= log.goal
            : log.mode === "target" && inRange(log.goal, ...conditioningLimits.burpeeTarget))));
}
