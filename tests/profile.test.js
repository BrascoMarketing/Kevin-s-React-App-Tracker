import { test } from "node:test";
import assert from "node:assert/strict";
import { loadProfile, normalizeProfile, PROFILE_KEY, profileInitials, profileLimits } from "../src/utils/profile.js";

const storage = values => ({ getItem: key => values[key] ?? null });
const blank = { title: "Fitness Tracker", subtitle: "", displayName: "" };
const custom = { displayName: "Riley J. Morgan", title: "My training", subtitle: "Steady progress" };

test("upgrades retain the original identity and a saved profile takes precedence", () => {
  const values = { exerciseLogs: "[{}]" };
  assert.deepEqual(loadProfile(storage(values)), {
    displayName: "Kevin Adams", title: "Operation Second Chapter", subtitle: "Physical Readiness",
  });
  values[PROFILE_KEY] = JSON.stringify(custom);
  assert.deepEqual(loadProfile(storage(values)), custom);
});

test("new users keep a neutral profile after creating a library", () => {
  const initial = loadProfile(storage({}));
  assert.deepEqual(initial, blank);
  assert.deepEqual(loadProfile(storage({ categoryOrder: "{}", [PROFILE_KEY]: JSON.stringify(initial) })), blank);
});

test("profile text is trimmed and blank fields have safe defaults", () => {
  assert.deepEqual(normalizeProfile({ title: "  ", subtitle: " ", displayName: " " }), blank);
  assert.deepEqual(normalizeProfile({ ...custom, displayName: " Riley J. Morgan ", title: " My training " }), custom);
  assert.equal(profileInitials("  riley  J.  morgan "), "RM");
  assert.equal(profileInitials("Élodie"), "É");
  assert.equal(profileInitials(" "), "");
});

test("malformed imported profiles are rejected and a damaged local profile can be replaced", () => {
  for (const value of [null, {}, { ...custom, title: 42 }, { ...custom, subtitle: "a\nb" },
    { ...custom, displayName: "x".repeat(profileLimits.displayName + 1) }]) {
    assert.throws(() => normalizeProfile(value), /Invalid tracker profile/);
    assert.deepEqual(loadProfile(storage({ [PROFILE_KEY]: JSON.stringify(value) })), blank);
  }
  assert.deepEqual(loadProfile(storage({ [PROFILE_KEY]: "{" })), blank);
});
