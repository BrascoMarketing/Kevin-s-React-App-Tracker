import { test } from "node:test";
import assert from "node:assert/strict";
import {
  loadWeeklyActivities, originalActivities, runSpacing, trainingWeek, validWeeklyActivities,
} from "../src/data/trainingSchedule.js";

const storage = values => ({ getItem: key => values[key] ?? null });

test("existing schedules retain their run days, core rounds, mobility and saved HIIT days", () => {
  const extras = loadWeeklyActivities(storage({ weeklySchedule: "{}" }));
  const week = trainingWeek({ Monday: "Push", Tuesday: "Pull", Thursday: "Core" }, extras, { Friday: true });
  assert.equal(week.length, 7);
  assert.equal(week[0].primary, "Rest");
  assert.equal(week[0].mobility, true);
  assert.equal(week[1].hiit, false);
  assert.equal(week[5].hiit, true);
  assert.deepEqual(week.map(day => day.coreRounds), [0, 0, 2, 0, 3, 0, 2]);
  assert.deepEqual(runSpacing(week), [
    { day: "Sunday", next: "Tuesday", hours: 48 },
    { day: "Tuesday", next: "Thursday", hours: 48 },
    { day: "Thursday", next: "Sunday", hours: 72 },
  ]);
});

test("new and explicitly empty schedules have no extras after reload", () => {
  assert.deepEqual(loadWeeklyActivities(storage({})), {});
  const extras = loadWeeklyActivities(storage({ categoryOrder: "{}", weeklyActivities: "{}" }));
  assert.deepEqual(extras, {});
  assert.deepEqual(runSpacing(trainingWeek({}, extras, {})), []);
});

test("primary changes leave multiple activities independent, including on rest days", () => {
  const extras = { Friday: { run: true, coreRounds: 4, mobility: true } };
  const primary = { Friday: "Custom" };
  const friday = trainingWeek(primary, extras, { Friday: true })[5];
  assert.deepEqual(friday, { day: "Friday", primary: "Custom", hiit: true, ...extras.Friday });
  const restWeek = trainingWeek({}, extras, { Friday: false });
  assert.deepEqual(restWeek[5], { ...friday, primary: "Rest", hiit: false });
  assert.deepEqual(runSpacing(restWeek), [{ day: "Friday", next: "Friday", hours: 168 }]);
  assert.deepEqual(runSpacing(trainingWeek({}, { ...extras, Saturday: { run: true } }, {})).map(g => g.hours), [24, 144]);
});

test("backup activities validate weekday names, flags and round counts", () => {
  assert.ok(validWeeklyActivities(originalActivities));
  assert.ok(validWeeklyActivities({ Monday: { run: false, coreRounds: 0, mobility: false } }));
  for (const value of [null, [], { Unknown: {} }, { Friday: null }, { Tuesday: { run: "yes" } },
    { Monday: { hiit: true } }, { Tuesday: { coreRounds: -1 } }, { Saturday: { coreRounds: 2.5 } }]) {
    assert.equal(validWeeklyActivities(value), false);
  }
});
