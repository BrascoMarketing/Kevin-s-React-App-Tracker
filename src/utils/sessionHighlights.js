import { dayKey, kickoffDefault, metrics, recordScopes } from "./reports.js";
import { isTimedSet } from "./workoutSets.js";

// Shared by completed exercise cards and the snapshot taken when Finish starts.
export function sessionHighlights(date, category, strengthLogs, history, kickoff = kickoffDefault) {
  const today = new Date(date).setHours(0, 0, 0, 0);
  const scopes = recordScopes(dayKey(date), kickoff).map(scope => ({ ...scope, bests: new Map() }));
  const previousDays = new Map();
  for (const log of history) {
    const day = new Date(log.date).setHours(0, 0, 0, 0);
    if (!log.completed || !(day < today) || !log.sets.length) continue;
    const { volume, hold } = metrics(log);
    const key = dayKey(day);
    for (const { start, bests } of scopes) {
      if (key < start) continue;
      const best = bests.get(log.exerciseId) ?? { volume: 0, hold: 0 };
      best.volume = Math.max(best.volume, volume);
      best.hold = Math.max(best.hold, hold);
      bests.set(log.exerciseId, best);
    }
    if (log.type === category) {
      previousDays.set(day, (previousDays.get(day) ?? 0) + volume);
    }
  }

  const records = [];
  let volume = 0;
  let categoryVolume = 0;
  let holdSeconds = 0;
  for (const log of strengthLogs) {
    const effort = metrics(log);
    const lifted = effort.volume;
    volume += lifted;
    if (log.type === category) categoryVolume += lifted;
    for (const set of log.sets) {
      if (isTimedSet(set)) holdSeconds += Number(set.durationSeconds);
    }
    for (const metric of ["volume", "hold"]) {
      const badges = scopes.filter(({ bests }) => {
        const prior = bests.get(log.exerciseId)?.[metric];
        return prior > 0 && effort[metric] > prior;
      }).map(scope => scope.key);
      if (badges.length) records.push({ exerciseId: log.exerciseId, name: log.name, [metric]: effort[metric], badges });
    }
  }
  const lastDay = [...previousDays.keys()].sort((a, b) => b - a)[0];
  const previous = previousDays.get(lastDay);
  const comparison = previous > 0 && categoryVolume > 0
    ? { date: new Date(lastDay), change: categoryVolume - previous }
    : null;
  return { category, volume, holdSeconds, comparison, records };
}
