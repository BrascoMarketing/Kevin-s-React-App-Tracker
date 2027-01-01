import "./TrainingSchedule.css";
import { PencilSquareIcon } from "@heroicons/react/24/outline";
import { hasExtras, runSpacing } from "../data/trainingSchedule";
import ScheduledActivities from "./ScheduledActivities";

const coreCircuit = [
  ["Sit-ups", "15–20 reps"],
  ["Hanging Leg Raises", "8–12 reps"],
  ["Russian Twists", "20 reps (10 per side)"],
  ["Plank", "45–60 seconds"],
];

export default function TrainingSchedule({ profile, week, viewedDayName, onEdit }) {
  const gaps = runSpacing(week);
  const coreDays = week.filter(plan => plan.coreRounds);
  const legDays = week.filter(plan => plan.primary === "Legs" && !hasExtras(plan));
  return (
    <section
      aria-labelledby="training-schedule-heading"
      className="min-w-0 space-y-4 rounded-xl border border-white/20 bg-white/10 p-4 text-white shadow-lg lg:col-span-2"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 id="training-schedule-heading" className="text-xl font-bold">Weekly Training Schedule</h2>
          <p className="text-sm text-gray-300 [overflow-wrap:anywhere]">
            {profile.title}{profile.subtitle && ` — ${profile.subtitle}`}
          </p>
        </div>
        <button type="button" onClick={onEdit} aria-haspopup="dialog"
          className="flex items-center gap-2 rounded-md border border-gray-600 px-3 py-2 text-sm text-[var(--ice)] hover:bg-white/5">
          <PencilSquareIcon width="17" /> Edit schedule
        </button>
      </div>

      <table aria-labelledby="training-schedule-heading" className="weekly-plan w-full text-left text-sm">
        <thead>
          <tr>
            <th scope="col" className="pb-2 pr-2">Day</th>
            <th scope="col" className="pb-2 pr-2">Primary Workout</th>
            <th scope="col" className="pb-2">Extra Activities</th>
          </tr>
        </thead>
        <tbody>
          {week.map(plan => {
            const { day, primary } = plan;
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
                <td className="py-2 pr-2">{primary}</td>
                <td className="py-2"><ScheduledActivities plan={plan} inTable /></td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <div className="space-y-2 border-t border-white/20 pt-4">
        <h3 className="font-semibold">Running frequency and recovery spacing</h3>
        <ul className="grid grid-cols-7 gap-1 text-center text-xs">
          {week.map(plan => (
            <li key={plan.day}>
              <span className="block text-gray-300">{plan.day.slice(0, 3)}</span>
              <span className={`mt-1 block rounded-md py-2 ${plan.run ? "bg-green-400/[0.15] font-semibold text-green-300" : "bg-white/5 text-gray-300"}`}>
                {plan.run ? "Run" : plan.primary !== "Rest" ? "Lift" : hasExtras(plan) ? "Other" : "Rest"}
              </span>
            </li>
          ))}
        </ul>
        <p className="text-sm text-gray-300">
          {gaps.length === 0 ? "No Couch to 5K runs scheduled." :
            gaps.map(({ day, next, hours }) => `${hours} hours from ${day} to ${next}`).join(" · ")}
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
          {coreDays.map(({ day, coreRounds }) => (
            <span className="block" key={day}><strong>{day}</strong> · {coreRounds} {coreRounds === 1 ? "round" : "rounds"}</span>
          ))}
          <strong>Rest:</strong> 30–60 seconds as needed
        </p>
      </div>

      <div>
        <h3 className="mb-2 font-semibold">Training Notes</h3>
        <ul className="list-disc space-y-1 pl-5 text-sm text-gray-300">
          {week.some(plan => plan.hiit) && <li><strong>HIIT:</strong> Start your circuit from Finish Workout on scheduled days.</li>}
          <li><strong>Core Circuit:</strong> Prioritize controlled movement and proper form. Avoid training to failure.</li>
          {legDays.map(({ day }) => <li key={day}><strong>{day}:</strong> No additional conditioning scheduled after leg day.</li>)}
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
