import { test } from "node:test";
import assert from "node:assert/strict";
import { annualArchive } from "../src/utils/backup.js";
import { sessionHighlights } from "../src/utils/sessionHighlights.js";
import {
  assessmentRows, filterDates, formatBadges, getWeeklyVolumeData, kickoffDefault, periodRange, previousYear, reportRecords,
  shift, strengthRows, summarize,
} from "../src/utils/reports.js";

const period = (id, today = "2027-01-02") => periodRange(id, today, kickoffDefault);
const effort = (day, weight) => ({
  date: new Date(day + "T23:59:59").getTime(), exerciseId: "row", type: "Pull",
  name: "Row", completed: true, sets: [{ reps: 10, weight }],
});
const history = [
  effort("2026-12-12", 150), effort("2026-12-13", 110), effort("2026-12-31", 120),
  effort("2027-01-01", 100), effort("2027-01-02", 130),
];

test("Sunday summary keeps Monday through Saturday in order across New Year's Day", () => {
  const logs = [
    effort("2027-01-01", 100), effort("2026-12-28", 150), effort("2027-01-01", 20),
    effort("2026-12-29", 80), effort("2026-12-27", 70), effort("2027-01-03", 90),
  ];
  assert.deepEqual(getWeeklyVolumeData(logs, new Date(2027, 0, 3)), {
    labels: ["12-28", "12-29", "12-30", "12-31", "1-1", "1-2"],
    volumes: [1500, 800, 0, 0, 1200, 0],
  });
});

test("kickoff is Sunday, immediately after the seven-day baseline", () => {
  assert.deepEqual(period("baseline"), { start: "2026-12-06", end: "2026-12-12" });
  assert.equal(period("week", "2026-12-13").start, kickoffDefault);
  assert.equal(filterDates(history, period("operation", "2026-12-12")).length, 0);
  assert.equal(filterDates(history, period("operation")).length, 4);
  const [row] = strengthRows(history, period("operation"), period("baseline"));
  assert.equal(row.baseline.value, 1500);
  assert.equal(row.latest.value, 1300);
});

test("calendar filters include local evenings, roll into January and clamp leap day", () => {
  assert.deepEqual(filterDates(history, period("ytd")), history.slice(3));
  assert.deepEqual(filterDates(history, period("previous")), history.slice(0,3));
  assert.deepEqual(filterDates(history, period("2026")), history.slice(0,3));
  assert.equal(period("30").start, "2026-12-04");
  assert.equal(period("month").start, "2027-01-01");
  assert.equal(previousYear(period("ytd", "2028-02-29")).end, "2027-02-28");
  assert.equal(shift("2027-03-14", 1), "2027-03-15");
  assert.equal(shift("2027-11-07", 1), "2027-11-08");
});

test("personal bests use independent histories and ignore first attempts, ties and future data", () => {
  const latest = history.at(-1);
  const future = effort("2027-01-12", 200);
  const all = [...history, future];
  const recap = sessionHighlights(latest.date, "Pull", [latest], all);
  assert.deepEqual(recap.records[0].badges, ["2027", "operation"]);
  const rows = reportRecords(all, period("ytd"), kickoffDefault);
  assert.equal(rows.length, 1);
  assert.deepEqual(rows[0].badges, recap.records[0].badges);
  assert.equal(sessionHighlights(future.date, "Pull", [future], all).records[0].badges.length, 3);
  assert.deepEqual(sessionHighlights(future.date, "Pull", [effort("2027-01-12",130)], all).records, []);
});

test("only the exercise that improved earns a trophy when two exercises share a name", () => {
  const prior = effort("2027-01-01", 120);
  const tied = effort("2027-01-02", 120);
  const oldHold = { ...prior, exerciseId: "timed", sets: [{ durationSeconds: 35 }] };
  const newHold = { ...oldHold, date: tied.date, sets: [{ durationSeconds: 40 }] };
  const { records } = sessionHighlights(tied.date, "Pull", [tied, newHold], [prior, oldHold, tied, newHold]);
  assert.equal(records.length, 1);
  assert.equal(records[0].exerciseId, "timed");
  assert.equal(records[0].hold, 40);
});

test("a program rename changes badge labels without merging annual and all-time records", () => {
  const [record] = reportRecords(history, period("ytd"), kickoffDefault);
  assert.equal(formatBadges(record.badges, "Spring training"), "2027 / Spring training");
  assert.equal(formatBadges(record.badges, "2027"), "2027 / 2027 (program)");
  assert.equal(formatBadges(record.badges, "All-time"), "2027 / All-time (program)");

  const best = effort("2027-01-03", 160);
  const recap = sessionHighlights(best.date, "Pull", [best], history);
  const [row] = reportRecords([...history, best], period("ytd", "2027-01-03"), kickoffDefault);
  assert.deepEqual(row.badges, recap.records[0].badges);
  assert.equal(formatBadges(row.badges, "All-time"), "All-time / 2027 / All-time (program)");
});

test("days count once across activity types, including standalone assessments", () => {
  const summary = summarize(history.slice(2), [{ date: history[3].date, seconds: 10 }], [{ date: "2027-01-03" }]);
  assert.equal(summary.days.size, 4);
  assert.equal(summary.longest, 4);
  assert.equal(summary.sets, 3);
  assert.equal(summary.volume, 3500);
  assert.equal(summary.peak[1], 1300);
});

test("assessment times preserve dates and separate resistance levels", () => {
  const records = [
    { exerciseId: "ruck", type: "time", date: "2026-12-06", value: 2340, resistance: 16 },
    { exerciseId: "ruck", type: "time", date: "2027-01-01", value: 2220, resistance: 16 },
    { exerciseId: "ruck", type: "time", date: "2027-01-02", value: 2400, resistance: 20 },
  ];
  const assessments = { exercises: [{ id: "ruck", name: "Ruck" }], records };
  const rows = assessmentRows(assessments, period("operation"), period("baseline"));
  assert.equal(rows.length, 2);
  assert.equal(rows[0].change, "\u22122:00");
  assert.equal(rows[1].first, "\u2014");
  const archive = annualArchive({ exerciseLogs: history, conditioningLogs: [], assessments }, 2027);
  assert.equal(archive.assessmentResults.length, 2);
  assert.equal(archive.workouts.length, 2);
  assert.equal(archive.kind, "annual-report");
  assert.equal("exerciseLogs" in archive, false);
  assert.equal(history.length, 5);
});
