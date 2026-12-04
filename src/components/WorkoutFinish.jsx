import { useState } from "react";
import { formatDuration, saveConditioningResult } from "../utils/conditioning";
import { BurpeeTimer, HiitTimer } from "./ConditioningTimers";

export default function WorkoutFinish({ date, weekday, category, strengthLogs, ready, settings, onLogsChange }) {
  const [session, setSession] = useState(null);
  const [error, setError] = useState("");
  const hiit = Boolean(settings.days[weekday]);

  function begin() {
    setSession({
      date: date.getTime(),
      id: crypto.randomUUID(),
      day: date.toDateString(),
      settings,
      phase: hiit ? "hiit" : settings.burpeeEnabled ? "burpee" : "summary",
      exercises: strengthLogs.length,
      sets: strengthLogs.reduce((sum, log) => sum + log.sets.length, 0),
    });
  }

  function finishPhase(result) {
    const { phase, id, date, settings } = session;
    if (result) {
      try {
        onLogsChange(saveConditioningResult({ ...result, id: `${id}-${phase}`, date }));
      } catch {
        setError("Could not save this result. Free some browser storage and try again.");
        return;
      }
    }
    setError("");
    setSession({
      ...session,
      [phase]: result,
      phase: phase === "hiit" && settings.burpeeEnabled ? "burpee" : "summary",
    });
  }

  if (!session && (category === "Rest" && !hiit && !settings.burpeeEnabled)) return null;

  return (
    <section className="space-y-3 rounded-xl border border-white/20 bg-white/10 p-4 text-white shadow-lg">
      <h2 className="text-xl font-bold">{session?.phase === "summary" ? "Workout Complete" : "Finish Workout"}</h2>
      {!session && (
        <>
          {!ready && <p className="text-sm text-gray-300">Mark your scheduled exercises and any selected bonus exercise done to continue.</p>}
          {ready && (
            <button className="rounded bg-green-700 px-3 py-2 hover:bg-green-600" onClick={begin}>
              {hiit || settings.burpeeEnabled ? "Continue to conditioning" : "Complete workout"}
            </button>
          )}
        </>
      )}
      {session && <p className="text-sm text-gray-300">{session.day}</p>}
      {session?.phase === "hiit" && <HiitTimer settings={session.settings} onFinish={finishPhase} />}
      {session?.phase === "burpee" && <BurpeeTimer settings={session.settings} onFinish={finishPhase} />}
      {session?.phase === "summary" && (
        <>
          <p>{session.exercises} strength exercises · {session.sets} sets</p>
          {session.hiit && <p>HIIT · {session.hiit.rounds} of {session.hiit.plannedRounds} rounds · {formatDuration(session.hiit.seconds)}</p>}
          {session.hiit === null && <p>HIIT skipped</p>}
          {session.burpee && <p>The Burpee Tax · {session.burpee.reps} reps · {formatDuration(session.burpee.seconds)}</p>}
          {session.burpee === null && <p>The Burpee Tax skipped</p>}
          <button className="rounded bg-gray-700 px-3 py-2 hover:bg-gray-600" onClick={() => setSession(null)}>Close summary</button>
        </>
      )}
      {error && <p role="alert" className="text-red-300">{error}</p>}
    </section>
  );
}
