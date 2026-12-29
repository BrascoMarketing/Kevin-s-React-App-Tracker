import { test } from "node:test";
import assert from "node:assert/strict";
import { completeExercise, dayWorkout, removeBonusExercise } from "../src/utils/dayWorkout.js";
import { summarize } from "../src/utils/reports.js";

const exercises = {
  press: { id: "press", name: "Press" },
  curl: { id: "curl", name: "Curl" },
  plank: { id: "plank", name: "Plank", timed: true },
  row: { id: "row", name: "Row" },
};
const date = new Date(2026, 11, 29, 12);
const press = {
  id: "p", exerciseId: "press", name: "Press", type: "Push", date: date.getTime(),
  completed: true, sets: [{ reps: 8, weight: 40 }],
};
const curl = {
  ...press, id: "c", exerciseId: "curl", name: "Curl", bonus: true, note: "Slow",
  sets: [{ reps: 10, weight: 15, note: "Left" }],
};
const plank = { ...press, id: "h", exerciseId: "plank", name: "Plank", bonus: true, sets: [{ durationSeconds: 45 }] };
const prior = { ...curl, id: "old", date: new Date(2026, 11, 22).getTime() };
const workout = (dayLogs, selectedIds) => dayWorkout({ exercises, scheduledIds: ["press"], dayLogs, selectedIds });

test("bonus selections keep their order and sets when completed out of order", () => {
  const selected = ["curl", "plank"];
  const { cards, options } = workout([press], selected);
  assert.deepEqual(cards.map(card => card.exercise.id), ["press", "curl", "plank"]);
  assert.deepEqual(options, [exercises.row]);
  const first = completeExercise([press], cards[2], { sets: plank.sets }, date, "Push");
  const pending = workout(first, selected).cards;
  assert.equal(pending[2].log, first[1]);
  const saved = completeExercise(first, pending[1], { sets: curl.sets, note: curl.note }, date, "Push");
  assert.equal(first.length, 2);
  assert.deepEqual(saved.map(log => log.sets), [press.sets, plank.sets, curl.sets]);
  assert.equal(saved[2].note, curl.note);
  assert.notEqual(saved[1].id, saved[2].id);
  assert.ok(saved.slice(1).every(log => log.bonus && log.completed && log.type === "Push"));
  const restored = workout(saved);
  assert.equal(restored.cards.length, 3);
  assert.deepEqual(restored.otherLogs, []);
  assert.deepEqual(restored.options, [exercises.row]);
});

test("a previously saved bonus stays available alongside new selections and unrelated history", () => {
  const old = { ...press, id: "other", exerciseId: "row", name: "Row" };
  const removed = { ...curl, id: "deleted", exerciseId: "removed", name: "Former exercise" };
  const { cards, options, otherLogs } = workout([press, curl, old, removed], ["curl", "plank"]);
  assert.deepEqual(cards.map(card => card.bonus), [false, true, true]);
  assert.equal(cards[1].log, curl);
  assert.equal(cards[2].log, undefined);
  assert.deepEqual(options, []);
  assert.deepEqual(otherLogs, [old, removed]);
});

test("extra sets update one scheduled or bonus log without splitting its history", () => {
  const logs = [prior, press, curl, plank];
  const cards = workout(logs.slice(1)).cards;
  const extra = { reps: 5, weight: 20 };
  const midnight = new Date(2026, 11, 29);
  for (const original of [press, curl]) {
    const card = cards.find(item => item.log === original);
    const draft = { sets: [...original.sets, extra], note: original.note };
    const saved = completeExercise(logs, card, draft, midnight, "Freestyle");
    const updated = saved[logs.indexOf(original)];
    assert.equal(updated.id, original.id);
    assert.equal(updated.date, original.date);
    assert.equal(updated.type, original.type);
    assert.equal(updated.note, original.note);
    assert.equal(Boolean(updated.bonus), Boolean(original.bonus));
    assert.deepEqual(updated.sets, draft.sets);
    assert.equal(original.sets.length, 1);
    assert.deepEqual(saved.filter(log => log !== updated), logs.filter(log => log !== original));
    const summary = summarize(saved.slice(1), [], []);
    assert.equal(summary.sets, 4);
    assert.equal(summary.volume, 570);
  }
});

test("removing a saved bonus preserves other bonuses, scheduled work and earlier dates", () => {
  const logs = [prior, press, curl, plank];
  const { cards } = workout(logs.slice(1));
  const remaining = removeBonusExercise(logs, cards.find(card => card.log === curl));
  assert.deepEqual(remaining, [prior, press, plank]);
  assert.equal(logs.length, 4);
  assert.deepEqual(removeBonusExercise(logs, cards[0]), logs);
  assert.ok(workout(remaining.slice(1)).options.includes(exercises.curl));
});

test("a bonus later added to the schedule appears only once and retains its history", () => {
  const logs = [press, curl];
  const { cards, options, otherLogs } = dayWorkout({
    exercises, scheduledIds: ["press", "curl"], selectedIds: ["curl"], dayLogs: logs,
  });
  assert.equal(cards.length, 2);
  assert.equal(cards[1].bonus, false);
  assert.equal(cards[1].log, curl);
  assert.deepEqual(otherLogs, []);
  assert.ok(!options.includes(exercises.curl));
  assert.deepEqual(removeBonusExercise(logs, cards[1]), logs);
  const saved = completeExercise(logs, cards[1], { sets: curl.sets, note: "" }, date, "Push");
  assert.equal(saved[1].bonus, true);
  assert.equal(saved[1].note, undefined);
  assert.equal(saved[1].sets[0].note, "Left");
});
