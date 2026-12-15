import "./TrainingSchedule.css";

const couchTo5k = "Couch to 5K";
const couchTo5kWithCore = `${couchTo5k} + Core Circuit`;

const weeklySchedule = [
  ["Sunday", couchTo5k, "Recovery / Mobility"],
  ["Monday", "Push", "HIIT"],
  ["Tuesday", "Pull", couchTo5kWithCore],
  ["Wednesday", "Legs", "—"],
  ["Thursday", "Core", couchTo5k],
  ["Friday", "Push Two", "HIIT"],
  ["Saturday", "Pull", "Core Circuit"],
];

const coreCircuit = [
  ["Sit-ups", "15–20 reps"],
  ["Hanging Leg Raises", "8–12 reps"],
  ["Russian Twists", "20 reps (10 per side)"],
  ["Plank", "45–60 seconds"],
];

const activityColors = {
  HIIT: "text-orange-400",
  "Core Circuit": "text-blue-400",
  [couchTo5k]: "text-green-400",
  [couchTo5kWithCore]: "text-green-400",
};

export default function TrainingSchedule({ viewedDayName }) {
  return (
    <section
      aria-labelledby="training-schedule-heading"
      className="min-w-0 space-y-4 rounded-xl border border-white/20 bg-white/10 p-4 text-white shadow-lg lg:col-span-2"
    >
      <div>
        <h2 id="training-schedule-heading" className="text-xl font-bold">Weekly Training Schedule</h2>
        <p className="text-sm text-gray-300">Operation Second Chapter — Physical Readiness</p>
      </div>

      <table aria-labelledby="training-schedule-heading" className="w-full text-left text-sm">
        <thead>
          <tr>
            <th scope="col" className="pb-2 pr-2">Day</th>
            <th scope="col" className="pb-2 pr-2">Primary Workout</th>
            <th scope="col" className="pb-2">Secondary Activity</th>
          </tr>
        </thead>
        <tbody>
          {weeklySchedule.map(([day, workout, activity]) => {
            const isViewedDay = day === viewedDayName;
            return (
              <tr
                key={day}
                aria-current={isViewedDay ? "true" : undefined}
                className={`relative border-t align-top ${isViewedDay ? "border-transparent bg-emerald-400/[0.14]" : "border-white/20"}`}
              >
                <th scope="row" className={`py-2 pl-2 pr-2 ${isViewedDay ? "font-bold text-emerald-100" : "font-medium"}`}>
                  {day}
                  {isViewedDay && (
                    <span aria-hidden="true" className="pointer-events-none absolute inset-px rounded-md border border-emerald-300/40 text-emerald-300">
                      <svg className="block h-full w-full overflow-visible" focusable="false">
                        <rect className="training-schedule-trace" width="100%" height="100%" rx="5" pathLength="100" />
                      </svg>
                    </span>
                  )}
                </th>
                <td className={`py-2 pr-2 ${activityColors[workout] ?? ""}`}>{workout}</td>
                <td className={`py-2 ${activityColors[activity] ?? ""}`}>{activity}</td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <div className="space-y-2 border-t border-white/20 pt-4">
        <h3 className="font-semibold">Running frequency and recovery spacing</h3>
        <ul className="grid grid-cols-7 gap-1 text-center text-xs">
          {weeklySchedule.map(([day, workout, activity]) => {
            const isRunDay = workout === couchTo5k || activity.startsWith(couchTo5k);

            return (
              <li key={day}>
                <span className="block text-gray-300">{day.slice(0, 3)}</span>
                <span className={`mt-1 block rounded-md py-2 ${isRunDay ? "bg-green-400/[0.15] font-semibold text-green-300" : "bg-white/5 text-gray-300"}`}>
                  {isRunDay ? "Run" : "Lift"}
                </span>
              </li>
            );
          })}
        </ul>
        <p className="text-sm text-gray-300">
          Runs are spaced 48 hours from Sunday to Tuesday, 48 hours from Tuesday to Thursday, and 72 hours from Thursday to Sunday.
        </p>
      </div>

      <div className="space-y-2">
        <h3 id="core-circuit-heading" className="font-semibold text-blue-400">Core Circuit</h3>
        <table aria-labelledby="core-circuit-heading" className="w-full text-left text-sm">
          <thead>
            <tr>
              <th scope="col" className="pb-2 pr-2">Exercise</th>
              <th scope="col" className="pb-2">Reps / Duration</th>
            </tr>
          </thead>
          <tbody>
            {coreCircuit.map(([exercise, duration]) => (
              <tr key={exercise} className="border-t border-white/20 align-top">
                <th scope="row" className="py-2 pr-2 font-medium">{exercise}</th>
                <td className="py-2">{duration}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="text-sm text-gray-300">
          <strong>Tuesday &amp; Saturday:</strong> 2 rounds<br />
          <strong>Thursday:</strong> 3 rounds<br />
          <strong>Rest:</strong> 30–60 seconds as needed
        </p>
      </div>

      <div>
        <h3 className="mb-2 font-semibold">Training Notes</h3>
        <ul className="list-disc space-y-1 pl-5 text-sm text-gray-300">
          <li><strong>HIIT:</strong> 10–15 minutes of quality conditioning.</li>
          <li><strong>Core Circuit:</strong> Prioritize controlled movement and proper form. Avoid training to failure.</li>
          <li><strong>Wednesday:</strong> No additional conditioning after leg day.</li>
          <li><strong>Fitness Assessments:</strong> Track performance, identify weaknesses, and adjust training accordingly.</li>
          <li><strong>Burpee Tax:</strong> Counts toward total conditioning workload. Reduce or skip when recovery demands it.</li>
        </ul>
      </div>

      <p className="rounded-lg border border-white/20 bg-black/20 p-3 text-sm">
        <strong>Qualification is the minimum.</strong><br />
        Excellence is the objective.<br />
        Durability is non-negotiable.
      </p>
    </section>
  );
}
