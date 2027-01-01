import { useState } from "react";
import { assessmentStats, availableAssessments, formatResult, measurementLabels } from "../utils/assessments";
import { parseCountdownDate } from "../utils/countdown";
const assessmentButton = "rounded bg-gray-700 px-3 py-2 text-sm text-white hover:bg-gray-600 disabled:opacity-50";

function StatsRow({ exercise, records, resistance }) {
  const stats = assessmentStats(exercise, records, resistance);
  const display = (value) => value == null ? "—" : formatResult(exercise.type, value);
  const change = stats && Math.abs(Number(stats.change.toFixed(8)));
  const changeLabel = exercise.type === "percentile"
    ? `${change} percentage points`
    : `${display(change)}${exercise.type === "reps" ? " reps" : ""}`;

  return (
    <tr className="border-t border-white/20 align-top">
      <th scope="row" className="break-words py-2 pr-2 font-medium">{exercise.name}{resistance !== undefined && <span className="block text-xs text-gray-300">{resistance} lbs</span>}</th>
      <td className="py-2 pr-2">{display(stats?.baseline)}</td>
      <td className="py-2 pr-2">
        {display(stats?.latest)}
        {stats && <span className="block text-xs text-gray-300">
          {stats.change === 0 ? "No change" : `${stats.change > 0 ? "+" : "−"}${changeLabel}`}
          <span className="sr-only"> from baseline</span>
        </span>}
      </td>
      <td className="py-2 pr-2">{display(stats?.best)}</td>
      <td className="py-2">
        {display(exercise.goal)}
        {stats?.progress != null && (
          <div className="text-xs text-gray-300">
            <progress className="block h-2 w-full max-w-24 accent-green-500" max="100" value={stats.progress}
              aria-label={`${exercise.name}${resistance === undefined ? "" : ` at ${resistance} lbs`} progress toward goal`} />
            {stats.reached ? "Goal met" : `${stats.progress}%`}
          </div>
        )}
      </td>
    </tr>
  );
}

export default function FitnessAssessments({ programTitle, data, onSave, onEdit }) {
  const [filter, setFilter] = useState("");
  const active = availableAssessments(data.exercises);
  const names = new Map(data.exercises.map((exercise) => [exercise.id, exercise.name]));
  const history = [...data.records].reverse().filter((record) => !filter || record.exerciseId === filter)
    .sort((a, b) => b.date.localeCompare(a.date));

  function remove(record) {
    if (window.confirm(`Delete the ${names.get(record.exerciseId)} assessment from ${record.date}?`)) {
      onSave({ ...data, records: data.records.filter((item) => item.id !== record.id) });
    }
  }

  function toggleArchive(id) {
    onSave({
      ...data,
      exercises: data.exercises.map((exercise) => exercise.id === id ? { ...exercise, archived: !exercise.archived } : exercise),
    });
  }

  return (
    <section className="min-w-0 rounded-xl border border-white/20 bg-white/10 p-4 text-white shadow-lg lg:col-span-2">
      <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-xl font-bold">Fitness Assessments</h2>
          <p className="text-sm text-gray-300 [overflow-wrap:anywhere]">{programTitle} — Personal Performance Benchmarks.</p>
        </div>
        <button className={assessmentButton} disabled={!active.length} onClick={() => onEdit({ kind: "record" })}>
          Log Assessment
        </button>
      </div>
      {active.length ? (
        <div className="overflow-x-auto" role="region" aria-label="Fitness assessment statistics" tabIndex={0}>
          <table className="w-full min-w-72 text-left text-sm">
            <thead><tr>{["Exercise", "Baseline", "Latest", "Personal Best", "Goal"].map((label) =>
              <th key={label} scope="col" className="pb-2 pr-2">{label}</th>)}</tr></thead>
            <tbody>{active.flatMap((exercise) => {
              const levels = exercise.resistance ? [...new Set(data.records
                .filter((record) => record.exerciseId === exercise.id && record.type === exercise.type &&
                  (record.duration ?? null) === exercise.duration && record.resistance !== undefined)
                .map((record) => record.resistance))].sort((a, b) => a - b) : [];
              return (levels.length ? levels : [undefined]).map((resistance) => (
                <StatsRow key={`${exercise.id}-${resistance}`} exercise={exercise} records={data.records}
                  resistance={resistance} />
              ));
            })}</tbody>
          </table>
        </div>
      ) : <p className="text-sm text-gray-300">Add or restore an exercise to log an assessment.</p>}

      <details className="mt-4">
        <summary className="cursor-pointer font-semibold">Assessment History ({data.records.length})</summary>
        <label className="my-2 block text-sm">Filter by exercise
          <select value={filter} onChange={(event) => setFilter(event.target.value)}
            className="ml-2 max-w-full rounded border border-gray-600 bg-gray-700 p-1 text-white">
            <option value="">All exercises</option>
            {data.exercises.map((exercise) => (
              <option key={exercise.id} value={exercise.id}>{exercise.name}{exercise.archived ? " (archived)" : ""}</option>
            ))}
          </select>
        </label>
        {!history.length && <p className="text-sm text-gray-300">No assessments logged for this selection.</p>}
        <ol className="max-h-80 space-y-2 overflow-auto">
          {history.map((record) => (
            <li key={record.id} className="rounded bg-gray-900 p-2 text-sm">
              <time dateTime={record.date} className="text-gray-300">
                {parseCountdownDate(record.date).toLocaleDateString(undefined, { timeZone: "UTC" })}
              </time>
              <p className="break-words">
                {names.get(record.exerciseId)} · {formatResult(record.type, record.value)}{record.type === "reps" ? " reps" : ""}
                {record.resistance !== undefined && ` at ${record.resistance} lbs`}
                {record.duration !== undefined && ` \u00b7 ${formatResult("time", record.duration)} duration`}
              </p>
              {(record.distance !== undefined || record.watts !== undefined) && (
                <p className="text-gray-300">
                  {[record.distance !== undefined && `${record.distance} m`,
                    record.watts !== undefined && `${record.watts} W average`].filter(Boolean).join(" · ")}
                </p>
              )}
              {record.notes && <p className="whitespace-pre-wrap break-words text-gray-300">{record.notes}</p>}
              <div className="mt-1 flex gap-3">
                <button className="underline" onClick={() => onEdit({ kind: "record", record })}>Edit</button>
                <button className="text-red-300 underline" onClick={() => remove(record)}>Delete</button>
              </div>
            </li>
          ))}
        </ol>
      </details>

      <details className="mt-4">
        <summary className="cursor-pointer font-semibold">Manage assessment exercises</summary>
        <button className={`my-2 ${assessmentButton}`} onClick={() => onEdit({ kind: "exercise" })}>Add exercise</button>
        <ul className="space-y-2">
          {data.exercises.map((exercise) => (
            <li key={exercise.id} className="flex flex-wrap items-center justify-between gap-2 rounded bg-gray-900 p-2 text-sm">
              <div className="min-w-0 break-words">
                <p>{exercise.name}{exercise.archived ? " (archived)" : !exercise.enabled ? " (disabled)" : ""}</p>
                <p className="text-gray-300">{measurementLabels[exercise.type]} · {exercise.goal === null ? "Goal unset" : `Goal ${formatResult(exercise.type, exercise.goal)}`}</p>
              </div>
              <div className="flex gap-3">
                <button className="underline" onClick={() => onEdit({ kind: "exercise", exercise })}>Edit</button>
                <button className="underline" onClick={() => toggleArchive(exercise.id)}>{exercise.archived ? "Restore" : "Archive"}</button>
              </div>
            </li>
          ))}
        </ul>
      </details>
    </section>
  );
}
