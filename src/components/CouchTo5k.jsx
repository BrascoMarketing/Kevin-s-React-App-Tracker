import { useState } from "react";
import { BellAlertIcon, CheckCircleIcon, ChevronDownIcon } from "@heroicons/react/24/solid";
import { localDateString } from "../utils/assessments";
import { runDays } from "../data/trainingSchedule";
import { loadRunProgress, runningPlan, workoutLabel } from "../utils/couchTo5k";
import "./CouchTo5k.css";

function duration(seconds) {
  if (seconds === 150) return "2½ minutes";
  if (seconds === 60) return "1 minute";
  return seconds % 60 ? `${seconds} seconds` : `${seconds / 60} minutes`;
}

function Prescription({ workout }) {
  const { intervals, minutes, repeats } = workout;
  return (
    <div className="run-prescription">
      <p>Start with a brisk 5-minute walk.</p>
      {minutes && <p>Alternate for {minutes} minutes total.</p>}
      {repeats && <p>Repeat this sequence {repeats} times.</p>}
      <ol>
        {intervals.map((seconds, index) => (
          <li key={index}>
            <span>{index % 2 === 0 ? "Jog" : "Walk"}</span>
            <strong>{duration(seconds)}{intervals.length === 1 && " continuously"}</strong>
          </li>
        ))}
      </ol>
    </div>
  );
}

function StartingPoint({ count, onSave }) {
  return (
    <details>
      <summary>{count ? "Adjust starting point" : "Already started?"}</summary>
      <form className="flex flex-wrap items-end gap-2 pt-2" onSubmit={event => {
        event.preventDefault();
        const index = Number(event.currentTarget.elements.nextWorkout.value);
        event.currentTarget.closest("details").open = false;
        onSave(Array(index).fill(null));
      }}>
        <label>Next unfinished workout
          <select name="nextWorkout" defaultValue={count} className="block rounded bg-gray-800 p-2 mt-1">
            {runningPlan.map((_, index) => (
              <option key={index} value={index}>{workoutLabel(index)}</option>
            ))}
          </select>
        </label>
        <button className="p-2 text-green-400">Set starting point</button>
      </form>
      <p className="mt-2 text-gray-300">Earlier workouts will count as complete without dates.</p>
    </details>
  );
}

export default function CouchTo5k({ date, weekday, progress, onSave }) {
  const scheduled = runDays.includes(weekday);
  const [expanded, setExpanded] = useState(scheduled);
  const [error, setError] = useState("");
  if (!progress) {
    return <p role="alert" className="panel">Couldn’t read Couch to 5K progress. Restore a full backup to recover it.</p>;
  }

  const day = localDateString(date);
  const dateLabel = date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  const count = progress.length;
  const next = runningPlan[count];
  const recorded = progress.lastIndexOf(day);
  const remind = scheduled && next && recorded === -1;

  function save(updated) {
    if (JSON.stringify(loadRunProgress()) !== JSON.stringify(progress)) {
      setError("Progress changed in another tab. Refresh to see the latest workout.");
      return;
    }
    try {
      onSave(updated);
      setError("");
    } catch {
      setError("Couldn’t save your run. Check browser storage and try again.");
    }
  }

  const completeButton = (
    <button className="run-complete" onClick={() => save([...progress, day])}>
      Mark complete for {dateLabel}
    </button>
  );

  return (
    <section className={`panel run-plan${remind ? " run-day" : ""}`} aria-labelledby="run-heading">
      <h2 id="run-heading">
        <button aria-expanded={expanded} aria-controls="run-details" onClick={() => setExpanded(!expanded)}>
          Couch to 5K
          {remind && <span><BellAlertIcon width="17" />{weekday} run</span>}
          {recorded >= 0 && <span><CheckCircleIcon width="17" />Logged {dateLabel}</span>}
          <ChevronDownIcon className="absolute right-0" width="20" />
        </button>
      </h2>
      <div className="run-status" role="status">
        <strong>{next ? `Next up · ${workoutLabel(count)}` : "Program complete"}</strong>
        <span>{count} of {runningPlan.length} complete</span>
      </div>
      <progress value={count} max={runningPlan.length} aria-label="Couch to 5K progress" />
      <div id="run-details" hidden={!expanded} className="space-y-3 pt-3 text-sm">
        {next && (
          <>
            <Prescription workout={next} />
            {recorded < 0 ? completeButton : (
              <details key={count}>
                <summary>Log another workout for {dateLabel}</summary>
                {completeButton}
              </details>
            )}
          </>
        )}
        {recorded >= 0 && <p className="text-green-400">{workoutLabel(recorded)} completed on {dateLabel}.</p>}
        {count > 0 && (
          <div className="flex flex-wrap justify-between items-start gap-2">
            <details className="grow">
              <summary>Completed workouts ({count})</summary>
              <ol className="max-h-48 overflow-auto mt-2">
                {progress.map((completed, index) => (
                  <li key={index} className="flex flex-wrap justify-between gap-2 py-1">
                    {workoutLabel(index)}
                    <span className="text-gray-300">{completed ?? "Before tracking"}</span>
                  </li>
                ))}
              </ol>
            </details>
            <button className="text-gray-300 underline py-1" onClick={() => save(progress.slice(0, -1))}>
              Undo last completion
            </button>
          </div>
        )}
        {!progress.some(Boolean) && <StartingPoint key={count} count={count} onSave={save} />}
        {error && <p role="alert" className="text-red-300">{error}</p>}
      </div>
    </section>
  );
}
