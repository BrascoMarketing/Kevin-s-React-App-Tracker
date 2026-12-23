import { test } from "node:test";
import assert from "node:assert/strict";
import { daylight, referencePoint } from "../src/utils/daylight.js";
import { palette } from "../src/utils/sky.js";

const chicago = [41.85, -87.65];
const winter = time => daylight(new Date(`2026-12-23T${time}:00-06:00`), chicago);

test("time zones resolve offline, with an offset-based fallback for unknown zones", () => {
  const date = new Date("2026-12-23T12:00:00Z");
  assert.deepEqual(referencePoint(date, "America/Chicago"), chicago);
  assert.deepEqual(referencePoint(date, "US/Central"), chicago);
  assert.deepEqual(referencePoint(date, "Unknown"), [0, -date.getTimezoneOffset() / 4]);
});

test("the sun rises, crosses the valley and lights the opposite slopes by sunset", () => {
  const morning = winter("08:00"), noon = winter("12:00"), evening = winter("16:00");
  assert.ok(morning.sun.x < noon.sun.x && noon.sun.x < evening.sun.x);
  assert.ok(noon.sun.lift > morning.sun.lift && noon.sun.lift > evening.sun.lift);
  assert.ok(morning.direction < 0 && evening.direction > 0);
  assert.ok(morning.warmth > noon.warmth && evening.warmth > noon.warmth);
  assert.equal(noon.stars, 0);
  assert.equal(noon.clouds, 1);
  assert.equal(noon.moon.visibility, 0);
  assert.notDeepEqual(palette(noon).near, palette(morning).near);
});

test("night shows stars, and moonlight depends on phase and whether the moon has risen", () => {
  const full = winter("05:07");
  const dark = daylight(new Date("2026-12-08T23:00:00-06:00"), chicago);
  assert.equal(full.sunlight, 0);
  assert.equal(full.clouds, 0);
  assert.ok(full.moon.fraction > 0.95 && full.moonlight > 0.5);
  assert.ok(dark.moon.fraction < 0.05 && dark.moon.altitude < 0);
  assert.equal(dark.moonlight, 0);
  assert.ok(dark.stars > full.stars && full.stars > 0);
});

test("day length changes with season and the same instant varies by location", () => {
  const summer = new Date("2026-06-23T06:00:00-05:00");
  assert.ok(daylight(summer, chicago).sun.altitude > 0);
  assert.ok(winter("06:00").sun.altitude < 0);
  assert.ok(daylight(summer, [34, -118]).sun.altitude < 0);
});

test("the lighting stays finite during midnight sun, polar night and DST changes", () => {
  const tromso = [69.65, 18.96];
  assert.ok(daylight(new Date("2026-06-21T00:00:00+02:00"), tromso).sun.altitude > 0);
  assert.ok(daylight(new Date("2026-12-21T12:00:00+01:00"), tromso).sun.altitude < 0);
  const before = daylight(new Date("2026-03-08T01:59:59-06:00"), chicago);
  const after = daylight(new Date("2026-03-08T03:00:00-05:00"), chicago);
  assert.ok(Math.abs(after.sun.x - before.sun.x) < 0.001);
  assert.ok(Math.abs(after.sun.lift - before.sun.lift) < 0.001);
});
