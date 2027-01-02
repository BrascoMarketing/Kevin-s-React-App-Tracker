import { localDateString, formatResult } from "./assessments.js";
import { getWorkoutVolume, isTimedSet } from "./workoutSets.js";
import { parseCountdownDate } from "./countdown.js";

export const kickoffDefault = "2026-12-13";
export const dayKey = value => typeof value === "string" && parseCountdownDate(value)
  ? value : localDateString(new Date(value));
export const inPeriod = (day, range) => day >= range.start && day <= range.end;
export const filterDates = (logs, range) => logs.filter(log => inPeriod(dayKey(log.date), range));

export function shift(day, offset) {
  const date = parseCountdownDate(day);
  date.setUTCDate(date.getUTCDate() + offset);
  return date.toISOString().slice(0, 10);
}

export function getWeeklyVolumeData(savedLogs, viewedDate) {
  const monday = new Date(viewedDate);
  monday.setDate(monday.getDate() - (monday.getDay() + 6) % 7);
  monday.setHours(0, 0, 0, 0);

  // Preserve Monday through Saturday in calendar order, even across New Year's Day.
  const volumeByDay = new Map();
  for (let offset = 0; offset < 6; offset++) {
    const day = new Date(monday);
    day.setDate(monday.getDate() + offset);
    volumeByDay.set(day.getTime(), 0);
  }

  for (const log of savedLogs) {
    const day = new Date(log.date).setHours(0, 0, 0, 0);
    if (volumeByDay.has(day)) {
      volumeByDay.set(day, volumeByDay.get(day) + getWorkoutVolume(log.sets));
    }
  }

  const labels = Array.from(volumeByDay.keys(), timestamp => {
    const date = new Date(timestamp);
    return `${date.getMonth() + 1}-${date.getDate()}`;
  });
  return { labels, volumes: [...volumeByDay.values()] };
}

export function periodRange(period, today, kickoff, custom) {
  const year = Number(today.slice(0, 4));
  const end = today;
  switch (period) {
    case "week": return { start: shift(today, -parseCountdownDate(today).getUTCDay()), end };
    case "month": return { start: today.slice(0, 8) + "01", end };
    case "30": return { start: shift(today, -29), end };
    case "operation": return { start: kickoff, end };
    case "baseline": return { start: shift(kickoff, -7), end: shift(kickoff, -1) };
    case "all": return { start: "", end };
    case "custom": return custom;
    default: {
      const y = period === "previous" ? year - 1 : period === "ytd" ? year : Number(period);
      return { start: y + "-01-01", end: y === year ? end : y + "-12-31" };
    }
  }
}

export function previousYear({ start, end }) {
  function back(day) {
    const key = Number(day.slice(0, 4)) - 1 + day.slice(4);
    return parseCountdownDate(key) ? key : key.slice(0, 8) + "28";
  }
  return { start: back(start), end: back(end) };
}

export function metrics(log) {
  return {
    volume: getWorkoutVolume(log.sets),
    hold: log.sets.reduce((best, set) => isTimedSet(set) ? Math.max(best, set.durationSeconds) : best, 0),
  };
}

// Keep record comparisons independent of the program's editable name.
export function recordScopes(day, kickoff) {
  const year = day.slice(0, 4);
  return [
    { key: "all", start: "" },
    { key: year, start: year + "-01-01" },
    ...(day >= kickoff ? [{ key: "operation", start: kickoff }] : []),
  ];
}

export function formatBadges(badges, programTitle) {
  const program = /^(all-time|\d{4})$/i.test(programTitle) ? `${programTitle} (program)` : programTitle;
  return badges.map(key => key === "operation" ? program : key === "all" ? "All-time" : key).join(" / ");
}

export function summarize(logs, conditioning, assessments) {
  const days = new Map();
  const exercises = new Map();
  let volume = 0;
  let sets = 0;
  for (const log of [...logs].sort((a,b) => dayKey(a.date).localeCompare(dayKey(b.date)))) {
    if (!log.sets.length) continue;
    const day = dayKey(log.date);
    const amount = getWorkoutVolume(log.sets);
    days.set(day, (days.get(day) ?? 0) + amount);
    volume += amount;
    sets += log.sets.length;
    const item = exercises.get(log.exerciseId) ?? { name: log.name, days: new Set(), first: 0 };
    item.days.add(day);
    if (amount > 0) {
      item.first ||= amount;
      item.last = amount;
    }
    exercises.set(log.exerciseId, item);
  }
  for (const log of [...conditioning, ...assessments]) {
    if (log.kind && !log.seconds && !log.reps && !log.rounds) continue;
    const day = dayKey(log.date);
    if (!days.has(day)) days.set(day, 0);
  }
  let streak = 0, longest = 0, last;
  for (const day of [...days.keys()].sort()) {
    streak = last && shift(last, 1) === day ? streak + 1 : 1;
    last = day;
    longest = Math.max(longest, streak);
  }
  const frequent = [...exercises.values()].sort((a,b) => b.days.size - a.days.size)[0];
  const improved = [...exercises.values()].filter(x => x.last > x.first)
    .sort((a,b) => (b.last - b.first) - (a.last - a.first))[0];
  const peak = [...days.entries()].filter(([,v]) => v > 0).sort((a,b) => b[1] - a[1])[0];
  return { volume, sets, days, longest, frequent, improved, peak, average: days.size ? volume / days.size : 0 };
}

export function assessmentRows(assessments, range, baseline) {
  const groups = new Map();
  const names = new Map(assessments.exercises.map(ex => [ex.id, ex.name]));
  for (const r of [...assessments.records].sort((a,b) => a.date.localeCompare(b.date))) {
    const key = JSON.stringify([r.exerciseId, r.type, r.duration, r.resistance]);
    const name = [names.get(r.exerciseId), r.duration && r.duration + " sec",
      r.resistance != null && r.resistance + " lb"].filter(Boolean).join(" / ");
    const row = groups.get(key) ?? { key, name, type: r.type };
    if (baseline && inPeriod(r.date, baseline)) row.first = r;
    if (inPeriod(r.date, range)) {
      if (!baseline) row.first ??= r;
      row.latest = r;
    }
    if (row.first || row.latest) groups.set(key, row);
  }
  const display = r => r ? formatResult(r.type, r.value) + (r.type === "reps" ? " reps" : "") : "—";
  return [...groups.values()].map(({ key, name, first, latest, type }) => {
    const diff = first && latest && first !== latest ? latest.value - first.value : null;
    const units = type === "percentile" ? " pts" : type === "reps" ? " reps" : "";
    return { key, name, first: display(first), latest: display(latest),
      change: diff == null ? "—" : diff === 0 ? "Unchanged" :
        (diff > 0 ? "+" : "−") + (type === "time" ? formatResult(type, Math.abs(diff)) : Number(Math.abs(diff).toFixed(4))) + units };
  });
}

// Compare against prior days, including history outside the visible report.
export function reportRecords(history, range, kickoff) {
  const previous = new Map();
  const results = [];
  const ordered = history.filter(log => log.completed && log.sets.length)
    .map(log => ({ log, day: dayKey(log.date) })).sort((a,b) => a.day.localeCompare(b.day));
  for (const { log, day } of ordered) {
    if (day > range.end) break;
    const effort = metrics(log);
    for (const metric of ["volume", "hold"]) {
      if (!effort[metric]) continue;
      const badges = [];
      for (const scope of recordScopes(day, kickoff)) {
        const key = JSON.stringify([log.exerciseId, metric, scope.key]);
        const best = previous.get(key);
        if (best && best.day < day && best.value < effort[metric]) badges.push(scope.key);
        if (!best || best.value < effort[metric]) previous.set(key, { day, value: effort[metric] });
      }
      if (badges.length && day >= range.start) {
        results.push({ day, name: log.name, metric, value: effort[metric], badges });
      }
    }
  }
  return results.reverse();
}

export function strengthRows(logs, range, baseline) {
  const rows = new Map();
  for (const log of logs) {
    const day = dayKey(log.date);
    const column = inPeriod(day, baseline) ? "baseline" : inPeriod(day, range) ? "latest" : null;
    if (!column || !log.completed || !log.sets.length) continue;
    const effort = metrics(log);
    for (const metric of ["volume", "hold"]) {
      if (!effort[metric]) continue;
      const key = JSON.stringify([log.exerciseId, metric]);
      const row = rows.get(key) ?? { key, name: log.name, metric };
      if (!row[column] || day >= row[column].day) row[column] = { day, value: effort[metric] };
      rows.set(key, row);
    }
  }
  return [...rows.values()].filter(row => row.baseline);
}
