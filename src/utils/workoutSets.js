import { formatDuration } from "./conditioning.js";

export function isTimedSet(set) {
  return Object.hasOwn(set, "durationSeconds");
}

export function describeWorkoutSet(set) {
  return isTimedSet(set)
    ? `${formatDuration(set.durationSeconds)} hold`
    : `${set.reps} reps @ ${set.weight} lbs`;
}

export function hasVolumeSets(log) {
  return log.sets.some((set) => !isTimedSet(set));
}

export function getWorkoutVolume(sets) {
  return sets.reduce((sum, set) => sum + (isTimedSet(set) ? 0 : set.reps * set.weight || 0), 0);
}
