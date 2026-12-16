export const couchTo5k = "Couch to 5K";
export const couchTo5kWithCore = `${couchTo5k} + Core Circuit`;

export const trainingSchedule = [
  ["Sunday", couchTo5k, "Recovery / Mobility"],
  ["Monday", "Push", "HIIT"],
  ["Tuesday", "Pull", couchTo5kWithCore],
  ["Wednesday", "Legs", "—"],
  ["Thursday", "Core", couchTo5k],
  ["Friday", "Push Two", "HIIT"],
  ["Saturday", "Pull", "Core Circuit"],
];

export const runDays = trainingSchedule
  .filter(([, workout, activity]) => workout === couchTo5k || activity.startsWith(couchTo5k))
  .map(([day]) => day);
