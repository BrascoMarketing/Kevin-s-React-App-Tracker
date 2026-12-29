import { v4 as uuidv4 } from "uuid";

export function dayWorkout({ exercises, scheduledIds, selectedIds = [], dayLogs }) {
  const saved = new Map(dayLogs.map(log => [log.exerciseId, log]));
  const cards = [];
  const included = new Set();

  function addCard(id, bonus) {
    const exercise = exercises[id];
    const log = saved.get(id);
    if (!exercise || included.has(id) || (bonus && log && !log.bonus)) return;
    cards.push({ exercise, bonus, log });
    included.add(id);
  }

  for (const id of scheduledIds) addCard(id, false);
  // Keep selection order even when bonuses are completed out of order.
  for (const id of selectedIds) addCard(id, true);
  for (const log of dayLogs) {
    if (log.bonus) addCard(log.exerciseId, true);
  }

  const options = Object.values(exercises).filter(ex => !included.has(ex.id) && !saved.has(ex.id));
  const displayedLogs = new Set(cards.map(card => card.log));
  return { cards, options, otherLogs: dayLogs.filter(log => !displayedLogs.has(log)) };
}

function sameEntry(log, saved) {
  return log.id === saved.id && log.exerciseId === saved.exerciseId && log.date === saved.date;
}

export function completeExercise(logs, { exercise, bonus, log }, draft, date, category) {
  const entry = {
    ...log,
    id: log?.id ?? uuidv4(),
    exerciseId: exercise.id,
    name: log?.name ?? exercise.name,
    type: log?.type ?? category,
    date: log?.date ?? date.getTime(),
    sets: draft.sets,
    completed: true,
    completedDate: Date.now(),
  };
  if (bonus) entry.bonus = true;
  if (draft.note?.trim()) entry.note = draft.note.trim();
  else delete entry.note;

  // Extra sets belong to the existing session for records and volume comparisons.
  return log
    ? logs.map(item => sameEntry(item, log) ? entry : item)
    : [...logs, entry];
}

export function removeBonusExercise(logs, { bonus, log }) {
  if (!bonus || !log?.bonus) return logs;
  return logs.filter(item => !item.bonus || !sameEntry(item, log));
}
