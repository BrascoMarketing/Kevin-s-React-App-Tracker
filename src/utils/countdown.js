const millisecondsPerDay = 86_400_000;

export function parseCountdownDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;

  const date = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value
    ? date
    : null;
}

export function getCountdownDays(value, viewedDate) {
  const targetDate = parseCountdownDate(value);
  if (!targetDate) return null;

  // Compare calendar days on a UTC scale so daylight saving and time of day do not affect the count.
  const viewedDay = new Date(0);
  viewedDay.setUTCFullYear(viewedDate.getFullYear(), viewedDate.getMonth(), viewedDate.getDate());
  return Math.max(0, (targetDate - viewedDay) / millisecondsPerDay);
}
